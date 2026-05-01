from rest_framework import serializers
from .models import Exercise, WorkoutSession, WorkoutSessionExercise, Set, WorkoutTemplate, WorkoutTemplateExercise


class ExerciseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Exercise
        fields = ['id', 'name', 'muscle_group', 'equipment', 'description', 'is_custom', 'created_by', 'created_at']
        read_only_fields = ['id', 'created_by', 'created_at']


class SetSerializer(serializers.ModelSerializer):
    class Meta:
        model = Set
        fields = [
            'id', 'set_number', 'set_type', 'weight_kg', 'reps',
            'duration_seconds', 'distance_meters', 'rpe', 'is_completed', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']


class WorkoutSessionExerciseSerializer(serializers.ModelSerializer):
    sets = SetSerializer(many=True, read_only=True)
    exercise = ExerciseSerializer(read_only=True)
    exercise_id = serializers.UUIDField(write_only=True)

    class Meta:
        model = WorkoutSessionExercise
        fields = ['id', 'exercise', 'exercise_id', 'order', 'notes', 'sets']
        read_only_fields = ['id']


class WorkoutSessionSerializer(serializers.ModelSerializer):
    class Meta:
        model = WorkoutSession
        fields = ['id', 'name', 'notes', 'started_at', 'ended_at', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']


class WorkoutSessionExerciseSlimSerializer(serializers.ModelSerializer):
    exercise = ExerciseSerializer(read_only=True)

    class Meta:
        model = WorkoutSessionExercise
        fields = ['id', 'exercise', 'order', 'notes']


class WorkoutSessionStatsSerializer(serializers.ModelSerializer):
    total_sets = serializers.SerializerMethodField()
    total_volume_kg = serializers.SerializerMethodField()

    class Meta:
        model = WorkoutSession
        fields = [
            'id', 'name', 'notes', 'started_at', 'ended_at', 'created_at', 'updated_at',
            'session_exercises', 'total_sets', 'total_volume_kg',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_total_sets(self, obj):
        return sum(se.sets.count() for se in obj.session_exercises.all())

    def get_total_volume_kg(self, obj):
        total = 0.0
        for se in obj.session_exercises.all():
            for s in se.sets.all():
                if s.weight_kg and s.reps:
                    total += float(s.weight_kg) * s.reps
        return round(total, 2)


class WorkoutSessionListSerializer(WorkoutSessionStatsSerializer):
    session_exercises = WorkoutSessionExerciseSlimSerializer(many=True, read_only=True)


class WorkoutSessionDetailSerializer(WorkoutSessionStatsSerializer):
    session_exercises = WorkoutSessionExerciseSerializer(many=True, read_only=True)


class WorkoutTemplateExerciseSerializer(serializers.ModelSerializer):
    exercise = ExerciseSerializer(read_only=True)
    exercise_id = serializers.UUIDField(write_only=True)

    class Meta:
        model = WorkoutTemplateExercise
        fields = ['id', 'exercise', 'exercise_id', 'order', 'target_sets', 'target_reps', 'target_weight_kg', 'notes']
        read_only_fields = ['id']


class WorkoutTemplateSerializer(serializers.ModelSerializer):
    template_exercises = WorkoutTemplateExerciseSerializer(many=True, read_only=True)

    class Meta:
        model = WorkoutTemplate
        fields = ['id', 'name', 'description', 'is_public', 'template_exercises', 'created_at', 'updated_at']
        read_only_fields = ['id', 'template_exercises', 'created_at', 'updated_at']
