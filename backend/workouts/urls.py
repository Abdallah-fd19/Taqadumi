from django.urls import path
from .views import (
    ExerciseListCreateView, ExerciseDetailView,
    WorkoutSessionListCreateView, WorkoutSessionDetailView,
    WorkoutSessionExerciseListCreateView, WorkoutSessionExerciseDetailView,
    SetListCreateView, SetDetailView,
    WorkoutTemplateListCreateView, WorkoutTemplateDetailView,
    WorkoutTemplateExerciseListCreateView, WorkoutTemplateExerciseDetailView,
    ExerciseProgressView,
)

urlpatterns = [
    # Exercises
    path('exercises/', ExerciseListCreateView.as_view()),
    path('exercises/<uuid:exercise_id>/', ExerciseDetailView.as_view()),

    # Sessions
    path('sessions/', WorkoutSessionListCreateView.as_view()),
    path('sessions/<uuid:session_id>/', WorkoutSessionDetailView.as_view()),
    path('sessions/<uuid:session_id>/exercises/', WorkoutSessionExerciseListCreateView.as_view()),
    path('sessions/<uuid:session_id>/exercises/<uuid:exercise_id>/', WorkoutSessionExerciseDetailView.as_view()),
    path('sessions/<uuid:session_id>/exercises/<uuid:exercise_id>/sets/', SetListCreateView.as_view()),
    path('sessions/<uuid:session_id>/exercises/<uuid:exercise_id>/sets/<uuid:set_id>/', SetDetailView.as_view()),

    # Progress
    path('progress/<uuid:exercise_id>/', ExerciseProgressView.as_view()),

    # Templates
    path('templates/', WorkoutTemplateListCreateView.as_view()),
    path('templates/<uuid:template_id>/', WorkoutTemplateDetailView.as_view()),
    path('templates/<uuid:template_id>/exercises/', WorkoutTemplateExerciseListCreateView.as_view()),
    path('templates/<uuid:template_id>/exercises/<uuid:exercise_id>/', WorkoutTemplateExerciseDetailView.as_view()),
]