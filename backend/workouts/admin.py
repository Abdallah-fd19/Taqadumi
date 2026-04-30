from django.contrib import admin
from .models import Exercise, WorkoutSession, WorkoutSessionExercise, Set, WorkoutTemplate, WorkoutTemplateExercise

admin.site.register(Exercise)
admin.site.register(WorkoutSession)
admin.site.register(WorkoutSessionExercise)
admin.site.register(Set)
admin.site.register(WorkoutTemplate)
admin.site.register(WorkoutTemplateExercise)
