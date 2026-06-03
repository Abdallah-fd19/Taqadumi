import os
from django.conf import settings
from .models import EmailVerificationToken, PasswordResetToken


def _send_email(to: str, subject: str, text: str):
    api_key = os.environ.get('RESEND_API_KEY')
    if not api_key:
        print(f"[EMAIL] No RESEND_API_KEY — would have sent to {to}: {subject}")
        return

    import resend
    resend.api_key = api_key
    resend.Emails.send({
        "from": settings.DEFAULT_FROM_EMAIL,
        "to": [to],
        "subject": subject,
        "text": text,
    })


def send_verification_email(user):
    EmailVerificationToken.objects.filter(user=user).delete()
    token_obj = EmailVerificationToken.objects.create(user=user)
    verify_url = f"{settings.FRONTEND_URL}/verify-email?token={token_obj.token}"

    _send_email(
        to=user.email,
        subject="Verify your Taqadumi account",
        text=(
            f"Hi {user.username},\n\n"
            f"Click the link below to verify your email address:\n\n"
            f"{verify_url}\n\n"
            f"This link expires in 24 hours.\n\n"
            f"If you didn't create a Taqadumi account, you can safely ignore this email."
        ),
    )


def send_password_reset_email(user):
    PasswordResetToken.objects.filter(user=user).delete()
    token_obj = PasswordResetToken.objects.create(user=user)
    reset_url = f"{settings.FRONTEND_URL}/reset-password?token={token_obj.token}"

    _send_email(
        to=user.email,
        subject="Reset your Taqadumi password",
        text=(
            f"Hi {user.username},\n\n"
            f"Click the link below to reset your password:\n\n"
            f"{reset_url}\n\n"
            f"This link expires in 1 hour.\n\n"
            f"If you didn't request a password reset, you can safely ignore this email."
        ),
    )
