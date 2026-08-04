<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class PasswordResetNotification extends Notification
{
    use Queueable;

    public function __construct(
        private readonly string $token
    ) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $resetUrl = rtrim(
            (string) config('iram.frontend_url'),
            '/'
        ).'/reset-password?'.http_build_query([
            'token' => $this->token,
            'email' => $notifiable->getEmailForPasswordReset(),
        ]);

        return (new MailMessage)
            ->subject('Reset your IRAM password')
            ->greeting("Hello {$notifiable->name},")
            ->line('We received a request to reset the password for your IRAM account.')
            ->action('Reset Password', $resetUrl)
            ->line('This password reset link expires in 60 minutes and can only be used once.')
            ->line('If you did not request a password reset, no action is required.');
    }
}
