<?php

namespace App\Policies;

use App\Models\AdminTaskBox;
use App\Models\AdminTaskCard;
use App\Models\User;

class TaskBoardPolicy
{
    public function editBox(User $actor, AdminTaskBox $box): bool
    {
        return $actor->can('board.write') && ($box->created_by === $actor->id || $this->isBoxMember($actor, $box));
    }

    public function deleteBox(User $actor, AdminTaskBox $box): bool
    {
        return $actor->can('board.write') && $box->created_by === $actor->id;
    }

    public function editCard(User $actor, AdminTaskCard $card): bool
    {
        return $actor->can('board.write') && $card->created_by === $actor->id;
    }

    public function decide(User $actor, AdminTaskCard $card): bool
    {
        return $actor->can('board.write') && ! $card->archived_at && $card->assignees->contains('id', $actor->id);
    }

    public function moveCard(User $actor, AdminTaskCard $card): bool
    {
        return $actor->can('board.write') && ! $card->archived_at
            && ($this->editCard($actor, $card) || $this->decide($actor, $card) || $this->isBoxMember($actor, $card->box));
    }

    public function editDecisionNote(User $actor, AdminTaskCard $card): bool
    {
        return $card->status !== 'pending' && $card->decided_by === $actor->id && $this->decide($actor, $card);
    }

    public function isBoxMember(User $actor, AdminTaskBox $box): bool
    {
        return $box->members->contains('id', $actor->id);
    }
}
