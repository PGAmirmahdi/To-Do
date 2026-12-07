<?php

namespace App\Services;

use App\Models\AdminTaskBoard;
use App\Models\AdminTaskBox;
use App\Models\AdminTaskCard;
use App\Models\User;
use App\Policies\TaskBoardPolicy;
use Closure;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

class TaskBoardService
{
    public const SLUG = 'admin-default-task-board';

    private const CARD_RELATIONS = ['assignees', 'decisions.user', 'decidedBy', 'creator', 'archivedBy', 'attachments.uploader'];

    public function __construct(
        private TaskBoardPolicy $policy,
        private TaskBoardPresenter $presenter,
        private TaskBoardActivity $activity,
        private TaskBoardNotificationService $notifications,
        private TaskCardAttachmentService $attachments,
    ) {}

    public function show(User $actor, array $filters = []): array
    {
        $board = $this->board();
        $board->load([
            'boxes.members',
            'boxes.cards' => function ($cards) use ($filters): void {
                match ($filters['archive'] ?? 'active') {
                    'only' => $cards->whereNotNull('archived_at'),
                    'with' => null,
                    default => $cards->whereNull('archived_at'),
                };

                if (filled($filters['search'] ?? null)) {
                    $search = $filters['search'];
                    $cards->where(function (Builder $query) use ($search): void {
                        $query->where('title', 'like', '%'.$search.'%')->orWhere('description', 'like', '%'.$search.'%');
                        if (ctype_digit($search)) {
                            $query->orWhereKey((int) $search);
                        }
                    });
                }
                if (! empty($filters['status'])) {
                    $cards->whereIn('status', $filters['status']);
                }
                if (! empty($filters['user_ids'])) {
                    $cards->whereHas('assignees', fn (Builder $users) => $users->whereKey($filters['user_ids']));
                }
            },
            ...array_map(fn (string $relation) => 'boxes.cards.'.$relation, self::CARD_RELATIONS),
        ]);

        return $this->presenter->board($board, $actor);
    }

    public function people(?string $search): array
    {
        return $this->eligibleUsers()
            ->when(filled($search), fn (Builder $users) => $users->where(function (Builder $query) use ($search): void {
                $pattern = '%'.$search.'%';
                $query->where('name', 'like', $pattern)->orWhere('email', 'like', $pattern)->orWhere('phone', 'like', $pattern);
            }))
            ->orderBy('name')->orderBy('id')->limit(120)->get()->map(TaskBoardPresenter::person(...))->all();
    }

    public function storeBox(User $actor, array $data): array
    {
        return $this->write(function (AdminTaskBoard $board) use ($actor, $data): array {
            $box = $board->boxes()->create([
                'title' => $data['title'], 'created_by' => $actor->id,
                'sort_order' => (int) $board->boxes()->reorder()->max('sort_order') + 1,
            ]);
            $box->members()->sync($this->eligibleIds($data['user_ids'] ?? []));
            $this->activity->record($board->id, $actor, 'box.created', $box);

            return $this->boxData($box, $actor);
        });
    }

    public function updateBox(User $actor, int $boxId, array $data): array
    {
        return $this->write(function (AdminTaskBoard $board) use ($actor, $boxId, $data): array {
            $box = $board->boxes()->with('members')->findOrFail($boxId);
            abort_unless($this->policy->editBox($actor, $box), 403, 'فقط سازنده یا اعضای ستون می‌توانند آن را ویرایش کنند.');
            $box->update(Arr::only($data, ['title']));
            if (array_key_exists('user_ids', $data)) {
                $members = $this->eligibleIds($data['user_ids'] ?? []);
                $box->members()->sync($members);
                foreach ($box->cards()->whereNull('archived_at')->with('assignees')->get() as $card) {
                    $previous = $card->assignees->modelKeys();
                    $next = array_values(array_intersect($members, $previous)) ?: $members;
                    $this->assign($card, $next, $previous, $actor);
                }
            }
            $this->activity->record($board->id, $actor, 'box.updated', $box);

            return $this->boxData($box, $actor);
        });
    }

    public function deleteBox(User $actor, int $boxId): void
    {
        $this->write(function (AdminTaskBoard $board) use ($actor, $boxId): void {
            $box = $board->boxes()->with('cards.attachments')->findOrFail($boxId);
            abort_unless($this->policy->deleteBox($actor, $box), 403, 'فقط سازنده ستون می‌تواند آن را حذف کند.');
            foreach ($box->cards as $card) {
                $card->attachments->each($this->attachments->removeAfterCommit(...));
            }
            $this->activity->record($board->id, $actor, 'box.deleted', $box);
            $box->delete();
        });
    }

    public function reorderBoxes(User $actor, array $rows): array
    {
        return $this->write(function (AdminTaskBoard $board) use ($actor, $rows): array {
            $ids = $board->boxes()->pluck('id')->all();
            $submitted = array_map('intval', array_column($rows, 'id'));
            $positions = array_map('intval', array_column($rows, 'sort_order'));
            sort($positions);
            abort_unless(count($ids) === count($submitted) && ! array_diff($ids, $submitted)
                && $positions === range(1, count($ids)), 422, 'همه ستون‌ها را با ترتیب پیوسته ارسال کنید.');
            foreach ($rows as $row) {
                $board->boxes()->whereKey($row['id'])->update(['sort_order' => $row['sort_order']]);
            }
            $this->activity->record($board->id, $actor, 'boxes.reordered', $board);

            return $this->show($actor);
        });
    }

    public function showCard(User $actor, int $cardId): array
    {
        $card = $this->card($this->board(), $cardId);
        $data = $this->cardData($card, $actor);

        return $data + ['box' => ['id' => $card->box->id, 'title' => $card->box->title]];
    }

    public function storeCard(User $actor, int $boxId, array $data): array
    {
        return $this->write(function (AdminTaskBoard $board) use ($actor, $boxId, $data): array {
            $box = $board->boxes()->with('members')->findOrFail($boxId);
            $assignees = $this->cardAssignees($box, $data['assignee_ids'] ?? [], useDefault: true);
            abort_if($assignees === [], 422, 'ابتدا حداقل یک عضو به ستون اضافه کنید.');
            $box->cards()->reorder()->increment('sort_order');
            $card = $box->cards()->create([
                'title' => $data['title'], 'description' => $data['description'] ?? null,
                'status' => 'pending', 'created_by' => $actor->id, 'sort_order' => 1,
            ]);
            $this->assign($card, $assignees, [], $actor);
            $this->activity->record($board->id, $actor, 'card.created', $card);

            return $this->cardData($card, $actor);
        });
    }

    public function updateCard(User $actor, int $cardId, array $data): array
    {
        return $this->write(function (AdminTaskBoard $board) use ($actor, $cardId, $data): array {
            $card = $this->card($board, $cardId);
            $this->authorizeCardEdit($actor, $card);
            $card->update(Arr::only($data, ['title', 'description']));
            if (array_key_exists('assignee_ids', $data)) {
                $this->assign($card, $this->cardAssignees($card->box, $data['assignee_ids'] ?? []), $card->assignees->modelKeys(), $actor);
            }
            $this->activity->record($board->id, $actor, 'card.updated', $card);

            return $this->cardData($card, $actor);
        });
    }

    public function deleteCard(User $actor, int $cardId): void
    {
        $this->write(function (AdminTaskBoard $board) use ($actor, $cardId): void {
            $card = $this->card($board, $cardId);
            $this->authorizeCardEdit($actor, $card);
            $card->attachments->each($this->attachments->removeAfterCommit(...));
            $this->activity->record($board->id, $actor, 'card.deleted', $card);
            $card->delete();
        });
    }

    public function archive(User $actor, int $cardId, bool $archived): array
    {
        return $this->write(function (AdminTaskBoard $board) use ($actor, $cardId, $archived): array {
            $card = $this->card($board, $cardId);
            if ($archived) {
                abort_unless($this->policy->moveCard($actor, $card), 403, 'فقط سازنده، مسئول کارت یا اعضای ستون می‌توانند آن را آرشیو کنند.');
            } else {
                $this->authorizeCardEdit($actor, $card);
            }
            $card->update(['archived_at' => $archived ? now() : null, 'archived_by' => $archived ? $actor->id : null]);
            $this->activity->record($board->id, $actor, $archived ? 'card.archived' : 'card.restored', $card);

            return $this->cardData($card, $actor);
        });
    }

    public function decide(User $actor, int $cardId, string $status, ?string $note = null): array
    {
        return $this->write(function (AdminTaskBoard $board) use ($actor, $cardId, $status, $note): array {
            $card = $this->card($board, $cardId);
            abort_unless($this->policy->decide($actor, $card), 403, 'فقط افراد مسئول می‌توانند وضعیت کارت را تغییر دهند.');
            $previous = $card->status;
            if ($status === 'pending') {
                if ($previous === 'pending') {
                    return $this->cardData($card, $actor);
                }
                $card->decisions()->delete();
                $card->fill(['decided_at' => null, 'decided_by' => null, 'decision_type' => null]);
                $card->decision_note = null;
            } else {
                abort_unless($previous === 'pending', 409, 'برای ثبت تصمیم جدید، ابتدا کارت را بازگشایی کنید.');
                $card->decisions()->updateOrCreate(['user_id' => $actor->id], ['decision' => $status]);
                $card->fill(['decided_at' => now(), 'decided_by' => $actor->id, 'decision_type' => $status]);
                $card->decision_note = filled($note) ? $this->decisionNote($actor, $status, $note) : null;
            }
            $card->status = $status;
            $card->save();
            $this->notifications->statusChanged($card, $previous, $actor);
            $this->activity->record($board->id, $actor, $status === 'pending' ? 'card.reopened' : 'card.decided', $card, [
                'previous_status' => $previous, 'status' => $status,
            ]);

            return $this->cardData($card, $actor);
        });
    }

    public function updateDecisionNote(User $actor, int $cardId, string $text): array
    {
        return $this->write(function (AdminTaskBoard $board) use ($actor, $cardId, $text): array {
            $card = $this->card($board, $cardId);
            abort_unless($this->policy->editDecisionNote($actor, $card), 403, 'فقط ثبت‌کننده نتیجه می‌تواند یادداشت آن را ویرایش کند.');

            if (($card->decision_note['text'] ?? null) !== $text) {
                $card->decision_note = $this->decisionNote($actor, $card->status, $text);
                $card->save();
                $this->activity->record($board->id, $actor, 'card.decision-note.updated', $card);
            }

            return $this->cardData($card, $actor);
        });
    }

    public function readNote(User $actor, int $cardId, string $noteId): void
    {
        $this->write(function (AdminTaskBoard $board) use ($actor, $cardId, $noteId): void {
            $card = $this->card($board, $cardId);
            $note = $card->decision_note;
            abort_unless(($note['id'] ?? null) === $noteId, 404);
            $note['reader_ids'] = array_values(array_unique([...($note['reader_ids'] ?? []), $actor->id]));
            $card->decision_note = $note;
            $card->save();
        });
    }

    public function reorderCards(User $actor, array $rows): array
    {
        return $this->write(function (AdminTaskBoard $board) use ($actor, $rows): array {
            $boxes = $board->boxes()->with(['members', 'cards' => fn ($query) => $query->whereNull('archived_at'), 'cards.assignees'])->get()->keyBy('id');
            $cards = $boxes->pluck('cards')->flatten(1)->keyBy('id');
            $moves = [];
            $changed = [];
            foreach ($rows as $row) {
                $card = $cards->get((int) $row['id']);
                $target = $boxes->get((int) $row['box_id']);
                abort_unless($card && $target, 409, 'برد تغییر کرده است. ترتیب را دوباره تنظیم کنید.');
                $source = $boxes->get($card->box_id);
                $card->setRelation('box', $source);
                if ($source->id !== $target->id) {
                    abort_unless($this->policy->moveCard($actor, $card) && $this->policy->isBoxMember($actor, $target), 403, 'برای انتقال کارت باید مجوز کارت و عضویت در ستون مقصد را داشته باشید.');
                    $moves[$source->id] = $moves[$target->id] = true;
                } elseif ((int) $row['sort_order'] !== $card->sort_order) {
                    $changed[$source->id][] = $card;
                }
            }
            foreach ($changed as $boxId => $group) {
                abort_unless(isset($moves[$boxId]) || collect($group)->contains(fn ($card) => $this->policy->moveCard($actor, $card)), 403, 'اجازه جابه‌جایی کارت‌های این ستون را ندارید.');
            }
            // Rebuild complete orders so partial move requests cannot leave duplicate positions.
            $rowsByCard = collect($rows)->keyBy('id');
            $orderedGroups = $cards->groupBy(fn (AdminTaskCard $card) => $rowsByCard->get($card->id)['box_id'] ?? $card->box_id);
            foreach ($orderedGroups as $targetId => $group) {
                if (! isset($moves[$targetId]) && ! isset($changed[$targetId])) {
                    continue;
                }
                $target = $boxes->get($targetId);
                $ordered = $group->sortBy(fn (AdminTaskCard $card) => [
                    $rowsByCard->get($card->id)['sort_order'] ?? $card->sort_order,
                    $rowsByCard->has($card->id) ? 0 : 1,
                    $card->id,
                ])->values();
                foreach ($ordered as $index => $card) {
                    if ($card->box_id !== $target->id) {
                        $previous = $card->assignees->modelKeys();
                        $members = $this->eligibleIds($target->members->modelKeys());
                        $this->assign($card, array_values(array_intersect($members, $previous)) ?: $members, $previous, $actor);
                    }
                    $card->update(['box_id' => $target->id, 'sort_order' => $index + 1]);
                }
            }
            if ($moves !== [] || $changed !== []) {
                $this->activity->record($board->id, $actor, 'cards.reordered', $board);
            }

            return $this->show($actor);
        });
    }

    public function addAttachments(User $actor, int $cardId, array $files): array
    {
        $writtenFiles = [];
        try {
            return $this->write(function (AdminTaskBoard $board) use ($actor, $cardId, $files, &$writtenFiles): array {
                $card = $this->card($board, $cardId);
                $this->authorizeCardEdit($actor, $card);
                foreach ($files as $file) {
                    $this->attachments->store($card, $file, $actor, $writtenFiles);
                }
                $this->activity->record($board->id, $actor, 'card.attachments.updated', $card);

                return $this->cardData($card, $actor);
            });
        } catch (\Throwable $exception) {
            foreach ($writtenFiles as [$disk, $path]) {
                $this->attachments->removeFile($disk, $path);
            }
            throw $exception;
        }
    }

    public function removeAttachment(User $actor, int $cardId, int $attachmentId): void
    {
        $this->write(function (AdminTaskBoard $board) use ($actor, $cardId, $attachmentId): void {
            $card = $this->card($board, $cardId);
            $this->authorizeCardEdit($actor, $card);
            $attachment = $card->attachments()->findOrFail($attachmentId);
            $this->attachments->removeAfterCommit($attachment);
            $attachment->delete();
            $this->activity->record($board->id, $actor, 'card.attachments.updated', $card);
        });
    }

    public function downloadAttachment(int $cardId, int $attachmentId): StreamedResponse
    {
        return $this->attachments->download($this->card($this->board(), $cardId)->attachments()->findOrFail($attachmentId));
    }

    private function board(): AdminTaskBoard
    {
        return AdminTaskBoard::firstOrCreate(['slug' => self::SLUG], ['title' => 'برد وظایف']);
    }

    private function write(Closure $operation): mixed
    {
        $board = $this->board();

        return DB::transaction(fn () => $operation(AdminTaskBoard::lockForUpdate()->findOrFail($board->id)));
    }

    private function card(AdminTaskBoard $board, int $cardId): AdminTaskCard
    {
        return AdminTaskCard::whereHas('box', fn (Builder $box) => $box->where('board_id', $board->id))
            ->with(['box.members', 'assignees'])->findOrFail($cardId);
    }

    private function boxData(AdminTaskBox $box, User $actor): array
    {
        return $this->presenter->box($box->load([
            'members', 'cards' => fn ($cards) => $cards->whereNull('archived_at'),
            ...array_map(fn (string $relation) => 'cards.'.$relation, self::CARD_RELATIONS),
        ]), $actor);
    }

    private function cardData(AdminTaskCard $card, User $actor): array
    {
        return $this->presenter->card($card->load(['box.members', ...self::CARD_RELATIONS]), $actor);
    }

    private function decisionNote(User $actor, string $status, string $text): array
    {
        return [
            'id' => (string) Str::uuid(), 'text' => $text, 'decision' => $status,
            'author_name' => $actor->name, 'reader_ids' => [$actor->id],
        ];
    }

    private function authorizeCardEdit(User $actor, AdminTaskCard $card): void
    {
        abort_unless($this->policy->editCard($actor, $card), 403, 'فقط سازنده کارت می‌تواند آن را ویرایش کند.');
    }

    private function eligibleUsers(): Builder
    {
        return User::permission('board.view')->permission('board.write')->where('active', true);
    }

    private function eligibleIds(array $ids): array
    {
        return $this->eligibleUsers()->whereKey($ids)->pluck('id')->all();
    }

    private function cardAssignees(AdminTaskBox $box, array $requested, bool $useDefault = false): array
    {
        $members = $this->eligibleIds($box->members->modelKeys());
        $assignees = array_values(array_intersect($members, $requested));
        abort_if(count($assignees) !== count(array_unique($requested)), 422, 'مسئولان کارت باید از اعضای فعال همین ستون باشند.');

        return $requested === [] && $useDefault ? $members : $assignees;
    }

    private function assign(AdminTaskCard $card, array $next, array $previous, User $actor): void
    {
        $card->assignees()->sync($next);
        $this->notifications->assigned($card, array_values(array_diff($next, $previous)), $actor);
    }
}
