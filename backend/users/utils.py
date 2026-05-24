from django.core.mail import send_mail
from django.conf import settings
from .models import EmailVerificationToken


def send_verification_email(user):
    EmailVerificationToken.objects.filter(user=user).delete()
    token_obj = EmailVerificationToken.objects.create(user=user)
    verify_url = f"{settings.FRONTEND_URL}/verify-email?token={token_obj.token}"

    send_mail(
        subject="Verify your GainTrack account",
        message=(
            f"Hi {user.username},\n\n"
            f"Click the link below to verify your email address:\n\n"
            f"{verify_url}\n\n"
            f"This link expires in 24 hours.\n\n"
            f"If you didn't create a GainTrack account, you can safely ignore this email."
        ),
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[user.email],
        fail_silently=False,
    )
