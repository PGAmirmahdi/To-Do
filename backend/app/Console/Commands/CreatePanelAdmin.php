<?php

namespace App\Console\Commands;

use App\Models\User;
use Database\Seeders\AccessSeeder;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class CreatePanelAdmin extends Command
{
    protected $signature = 'panel:admin {email} {--name=مدیر پنل} {--phone=}';

    protected $description = 'Create the panel owner with an interactively entered password';

    public function handle(): int
    {
        $password = $this->secret('Password (at least 10 characters)');
        $data = Validator::make([
            'email' => strtolower($this->argument('email')),
            'name' => $this->option('name'),
            'phone' => $this->option('phone'),
            'password' => $password,
        ], [
            'email' => ['required', 'email', 'max:255', 'unique:users'],
            'name' => ['required', 'string', 'max:120'],
            'phone' => ['nullable', 'regex:/^09[0-9]{9}$/D', 'unique:users'],
            'password' => ['required', 'string', 'min:10', 'max:72'],
        ])->validate();

        DB::transaction(function () use ($data): void {
            $this->callSilent('db:seed', ['--class' => AccessSeeder::class, '--force' => true]);
            User::create($data)->assignRole('super-admin');
        });
        $this->info('Panel administrator created.');

        return self::SUCCESS;
    }
}
