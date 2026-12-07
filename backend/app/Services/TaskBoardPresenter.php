<?php

namespace App\Services;

use App\Models\AdminTaskBoard;
use App\Models\AdminTaskBox;
use App\Models\AdminTaskCard;
use App\Models\AdminTaskCardAttachment;
use App\Models\User;
use App\Policies\TaskBoardPolicy;

class TaskBoardPresenter
{
    public function __construct(private TaskBoardPolicy $policy) {}

    public function board(AdminTaskBoard $board, User $actor): array
    {
        $boxes = $board->boxes->map(fn (AdminTaskBox $box) => $this->box($box, $actor));
        $cards = $boxes->pluck('cards')->flatten(1);
        $statuses = $cards->countBy('status');

        return [
            'id' => $board->id,
            'title' => $board->title,
            'summary' => [
                'boxes' => $boxes->count(), 'cards' => $cards->count(),
                'pending' => $statuses->get('pending', 0), 'done' => $statuses->get('done', 0),
                'canceled' => $statuses->get('canceled', 0), 'archived' => $cards->where('is_archived', true)->count(),
            ],
            'boxes' => $boxes->values(),
        ];
    }

    public function box(AdminTaskBox $box, User $actor): array
    {
        return [
            'id' => $box->id, 'title' => $box->title, 'sort_order' => $box->sort_order,
            'created_by_id' => $box->created_by,
            'created_at' => $box->created_at?->toISOString(),
            'members' => $box->members->map(self::person(...)),
            'cards' => $box->cards->map(fn (AdminTaskCard $card) => $this->card($card->setRelation('box', $box), $actor)),
            'can_edit' => $this->policy->editBox($actor, $box),
            'can_delete' => $this->policy->deleteBox($actor, $box),
        ];
    }

    public function card(AdminTaskCard $card, User $actor): array
    {
        $note = $card->decision_note;
        if ($note) {
            $note['is_read'] = in_array($actor->id, $note['reader_ids'] ?? [], true);
            unset($note['reader_ids']);
        }

        return [
            'id' => $card->id, 'box_id' => $card->box_id, 'title' => $card->title,
            'description' => $card->description, 'status' => $card->status, 'sort_order' => $card->sort_order,
            'assignees' => $card->assignees->map(self::person(...)),
            'decisions' => $card->decisions->map(fn ($decision) => [
                'id' => $decision->id, 'decision' => $decision->decision,
                'user' => self::person($decision->user),
                'created_at' => $decision->created_at?->toISOString(),
            ]),
            'creator' => self::person($card->creator),
            'decided_by' => self::person($card->decidedBy), 'decision_type' => $card->decision_type,
            'decided_at' => $card->decided_at?->toISOString(), 'decision_note' => $note,
            'is_archived' => $card->archived_at !== null, 'archived_at' => $card->archived_at?->toISOString(),
            'archived_by' => self::person($card->archivedBy),
            'attachments' => $card->attachments->map($this->attachment(...)),
            'attachment_count' => $card->attachments->count(),
            'can_view_details' => true,
            'can_edit' => $this->policy->editCard($actor, $card),
            'can_archive' => $this->policy->moveCard($actor, $card),
            'can_reorder' => $this->policy->moveCard($actor, $card),
            'can_decide' => $this->policy->decide($actor, $card),
            'can_edit_decision_note' => $this->policy->editDecisionNote($actor, $card),
            'created_at' => $card->created_at?->toISOString(), 'updated_at' => $card->updated_at?->toISOString(),
        ];
    }

    public static function person(?User $user): ?array
    {
        return $user ? ['id' => $user->id, 'name' => $user->name, 'avatar_index' => $user->avatar_index] : null;
    }

    private function attachment(AdminTaskCardAttachment $attachment): array
    {
        return [
            'id' => $attachment->id, 'name' => $attachment->original_name,
            'size' => $attachment->size, 'mime_type' => $attachment->mime_type,
            'url' => route('task-board.attachments.download', [$attachment->card_id, $attachment->id], false),
            'uploaded_by' => self::person($attachment->uploader),
            'created_at' => $attachment->created_at?->toISOString(),
        ];
    }
}
