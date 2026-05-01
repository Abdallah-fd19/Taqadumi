from django.db import models
from users.models import User
import uuid


class Exercise(models.Model):

    class MuscleGroup(models.TextChoices):
        CHEST = 'chest', 'Chest'
        BACK = 'back', 'Back'
        SHOULDERS = 'shoulders', 'Shoulders'
        ARMS = 'arms', 'Arms'
        LEGS = 'legs', 'Legs'
        CORE = 'core', 'Core'
        CARDIO = 'cardio', 'Cardio'

    class Equipment(models.TextChoices):
        BARBELL = 'barbell', 'Barbell'
        DUMBBELL = 'dumbbell', 'Dumbbell'
        MACHINE = 'machine', 'Machine'
        CABLE = 'cable', 'Cable'
        BODYWEIGHT = 'bodyweight', 'Bodyweight'
        OTHER = 'other', 'Other'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=100)
    muscle_group = models.CharField(max_length=50, choices=MuscleGroup.choices)
    equipment = models.CharField(max_length=50, choices=Equipment.choices)
    description = models.TextField(null=True, blank=True)
    is_custom = models.BooleanField(default=False)
    created_by = models.ForeignKey(User, on_delete=models.CASCADE, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [
            models.Index(fields=['muscle_group']),
            models.Index(fields=['created_by', 'is_custom']),
        ]

    def __str__(self):
        return self.name


class WorkoutSession(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='workout_sessions')
    name = models.CharField(max_length=100, blank=True)
    notes = models.TextField(null=True, blank=True)
    started_at = models.DateTimeField()
    ended_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        indexes = [
            models.Index(fields=['user', 'started_at']),
        ]
        ordering = ['-started_at']

    def __str__(self):
        return f"{self.user} — {self.name or self.started_at.date()}"


class WorkoutSessionExercise(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    session = models.ForeignKey(WorkoutSession, on_delete=models.CASCADE, related_name='session_exercises')
    exercise = models.ForeignKey(Exercise, on_delete=models.PROTECT, related_name='session_exercises') #PROTECT prevents a delete action on the exercise instance, if this instance was referenced with a WorkoutSessionExercise instance
    order = models.PositiveSmallIntegerField(default=0)
    notes = models.TextField(null=True, blank=True)

    class Meta:
        ordering = ['order']
        unique_together = [('session', 'order'), ('session', 'exercise')]

    def __str__(self):
        return f"{self.session} — {self.exercise.name}"


class Set(models.Model):

    class SetType(models.TextChoices):
        NORMAL = 'normal', 'Normal'
        WARMUP = 'warmup', 'Warm-up'
        DROP = 'drop', 'Drop Set'
        FAILURE = 'failure', 'To Failure'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    session_exercise = models.ForeignKey(WorkoutSessionExercise, on_delete=models.CASCADE, related_name='sets')
    set_number = models.PositiveSmallIntegerField()
    set_type = models.CharField(max_length=10, choices=SetType.choices, default=SetType.NORMAL)
    weight_kg = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    reps = models.PositiveSmallIntegerField(null=True, blank=True)
    duration_seconds = models.PositiveIntegerField(null=True, blank=True)
    distance_meters = models.DecimalField(max_digits=8, decimal_places=2, null=True, blank=True)
    rir = models.DecimalField(max_digits=3, decimal_places=1, null=True, blank=True)
    is_completed = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['set_number']

    def __str__(self):
        return f"Set {self.set_number} — {self.session_exercise}"


class WorkoutTemplate(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='workout_templates')
    name = models.CharField(max_length=100)
    description = models.TextField(null=True, blank=True)
    is_public = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        indexes = [
            models.Index(fields=['user', 'is_public']),
        ]

    def __str__(self):
        return self.name


class WorkoutTemplateExercise(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    template = models.ForeignKey(WorkoutTemplate, on_delete=models.CASCADE, related_name='template_exercises')
    exercise = models.ForeignKey(Exercise, on_delete=models.PROTECT, related_name='template_exercises')
    order = models.PositiveSmallIntegerField(default=0)
    target_sets = models.PositiveSmallIntegerField(null=True, blank=True)
    target_reps = models.PositiveSmallIntegerField(null=True, blank=True)
    target_weight_kg = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    notes = models.TextField(null=True, blank=True)

    class Meta:
        ordering = ['order']
        unique_together = [('template', 'order')]

    def __str__(self):
        return f"{self.template.name} — {self.exercise.name}"
