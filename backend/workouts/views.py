from django.db import IntegrityError
from django.db.models import Q
from decimal import Decimal
from .models import Exercise, WorkoutSession, WorkoutSessionExercise, Set, WorkoutTemplate, WorkoutTemplateExercise
from .serializers import ExerciseSerializer, WorkoutSessionSerializer, WorkoutSessionListSerializer, WorkoutSessionDetailSerializer, WorkoutSessionExerciseSerializer, SetSerializer, WorkoutTemplateSerializer, WorkoutTemplateExerciseSerializer
from rest_framework.permissions import IsAuthenticated
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.pagination import PageNumberPagination

class ExerciseListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    # /exercises/
    def get(self, request):
        exercises = Exercise.objects.filter(
            Q(is_custom=False) | Q(created_by=request.user)
        ).order_by('name')

        search_name = request.query_params.get("search", "").strip()
        if search_name:
            exercises = exercises.filter(name__icontains=search_name)
            
        muscle_group_filter = request.query_params.get("muscle_group", "").strip()
        if muscle_group_filter:
            exercises = exercises.filter(muscle_group=muscle_group_filter)
            
        paginator = PageNumberPagination()
        paginator.page_size = 8
        paginated_qs = paginator.paginate_queryset(exercises, request)
        serializer = ExerciseSerializer(paginated_qs, many=True)
        return paginator.get_paginated_response(serializer.data)
    
    # /exercises/
    def post(self, request):
        serializer = ExerciseSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(created_by=request.user, is_custom=True)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class ExerciseDetailView(APIView):
    permission_classes = [IsAuthenticated]

    # /exercises/{exercise_id}/
    def get(self, request, exercise_id):
        try:
            exercise = Exercise.objects.get(id=exercise_id)
        except Exercise.DoesNotExist:
            return Response({"detail": "exercise does not exist"}, status=status.HTTP_404_NOT_FOUND)

        serializer = ExerciseSerializer(exercise)
        return Response(serializer.data, status=status.HTTP_200_OK)

    # /exercises/{exercise_id}/
    def patch(self, request, exercise_id):
        try:
            exercise = Exercise.objects.get(id=exercise_id, created_by=request.user)
        except Exercise.DoesNotExist:
            return Response({"detail": "exercise does not exist"}, status=status.HTTP_404_NOT_FOUND)

        serializer = ExerciseSerializer(exercise, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    # /exercises/{exercise_id}/
    def delete(self, request, exercise_id):
        try:
            exercise = Exercise.objects.get(id=exercise_id, created_by=request.user)
        except Exercise.DoesNotExist:
            return Response({"detail": "exercise does not exist"}, status=status.HTTP_404_NOT_FOUND)

        exercise.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class WorkoutSessionListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    # /sessions/
    def get(self, request):
        sessions = (
            WorkoutSession.objects
            .filter(user=request.user)
            .prefetch_related('session_exercises__exercise', 'session_exercises__sets')
            .order_by('-started_at')
        )
        paginator = PageNumberPagination()
        paginator.page_size = 6
        paginated_qs = paginator.paginate_queryset(sessions, request)
        serializer = WorkoutSessionListSerializer(paginated_qs, many=True)
        return paginator.get_paginated_response(serializer.data)

    # /sessions/
    def post(self, request):
        serializer = WorkoutSessionSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(user=request.user)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class WorkoutSessionDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get_object(self, session_id, user):
        try:
            return (
                WorkoutSession.objects
                .prefetch_related('session_exercises__exercise', 'session_exercises__sets')
                .get(id=session_id, user=user)
            )
        except WorkoutSession.DoesNotExist:
            return None

    # /sessions/{session_id}/
    def get(self, request, session_id):
        session = self.get_object(session_id, request.user)
        if session is None:
            return Response({"detail": "session does not exist"}, status=status.HTTP_404_NOT_FOUND)
        serializer = WorkoutSessionDetailSerializer(session)
        return Response(serializer.data, status=status.HTTP_200_OK)

    # /sessions/{session_id}/
    def patch(self, request, session_id):
        session = self.get_object(session_id, request.user)
        if session is None:
            return Response({"detail": "session does not exist"}, status=status.HTTP_404_NOT_FOUND)
        serializer = WorkoutSessionSerializer(session, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    # /sessions/{session_id}/
    def delete(self, request, session_id):
        session = self.get_object(session_id, request.user)
        if session is None:
            return Response({"detail": "session does not exist"}, status=status.HTTP_404_NOT_FOUND)
        session.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class WorkoutSessionExerciseListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get_session(self, session_id, user):
        try:
            return WorkoutSession.objects.get(id=session_id, user=user)
        except WorkoutSession.DoesNotExist:
            return None

    # /sessions/{session_id}/exercises/
    def post(self, request, session_id):
        session = self.get_session(session_id, request.user)
        if session is None:
            return Response({"detail": "session does not exist"}, status=status.HTTP_404_NOT_FOUND)
        serializer = WorkoutSessionExerciseSerializer(data=request.data)
        if serializer.is_valid():
            order = session.session_exercises.count()
            try:
                serializer.save(session=session, order=order)
            except IntegrityError:
                return Response({"detail": "exercise already in session"}, status=status.HTTP_400_BAD_REQUEST)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class WorkoutSessionExerciseDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get_object(self, session_id, exercise_id, user):
        try:
            return WorkoutSessionExercise.objects.get(
                exercise__id=exercise_id,
                session__id=session_id,
                session__user=user
            )
        except WorkoutSessionExercise.DoesNotExist:
            return None

    # /sessions/{session_id}/exercises/{exercise_id}/
    def patch(self, request, session_id, exercise_id):
        session_exercise = self.get_object(session_id, exercise_id, request.user)
        if session_exercise is None:
            return Response({"detail": "not found"}, status=status.HTTP_404_NOT_FOUND)
        serializer = WorkoutSessionExerciseSerializer(session_exercise, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    # /sessions/{session_id}/exercises/{exercise_id}/
    def delete(self, request, session_id, exercise_id):
        session_exercise = self.get_object(session_id, exercise_id, request.user)
        if session_exercise is None:
            return Response({"detail": "not found"}, status=status.HTTP_404_NOT_FOUND)
        session_exercise.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class SetListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get_session_exercise(self, session_id, exercise_id, user):
        try:
            return WorkoutSessionExercise.objects.get(
                exercise__id=exercise_id,
                session__id=session_id,
                session__user=user
            )
        except WorkoutSessionExercise.DoesNotExist:
            return None

    # /sessions/{session_id}/exercises/{exercise_id}/sets/
    def post(self, request, session_id, exercise_id):
        session_exercise = self.get_session_exercise(session_id, exercise_id, request.user)
        if session_exercise is None:
            return Response({"detail": "not found"}, status=status.HTTP_404_NOT_FOUND)
        serializer = SetSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(session_exercise=session_exercise)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class SetDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get_object(self, session_id, exercise_id, set_id, user):
        try:
            return Set.objects.get(
                id=set_id,
                session_exercise__exercise__id=exercise_id,
                session_exercise__session__id=session_id,
                session_exercise__session__user=user
            )
        except Set.DoesNotExist:
            return None

    # /sessions/{session_id}/exercises/{exercise_id}/sets/{set_id}/
    def patch(self, request, session_id, exercise_id, set_id):
        set_obj = self.get_object(session_id, exercise_id, set_id, request.user)
        if set_obj is None:
            return Response({"detail": "not found"}, status=status.HTTP_404_NOT_FOUND)
        serializer = SetSerializer(set_obj, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    # /sessions/{session_id}/exercises/{exercise_id}/sets/{set_id}/
    def delete(self, request, session_id, exercise_id, set_id):
        set_obj = self.get_object(session_id, exercise_id, set_id, request.user)
        if set_obj is None:
            return Response({"detail": "not found"}, status=status.HTTP_404_NOT_FOUND)
        set_obj.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class WorkoutTemplateListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    # /templates/
    def get(self, request):
        templates = WorkoutTemplate.objects.filter(user=request.user)
        serializer = WorkoutTemplateSerializer(templates, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    # /templates/
    def post(self, request):
        serializer = WorkoutTemplateSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(user=request.user)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class WorkoutTemplateDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get_object(self, template_id, user):
        try:
            return WorkoutTemplate.objects.get(id=template_id, user=user)
        except WorkoutTemplate.DoesNotExist:
            return None

    # /templates/{template_id}/
    def get(self, request, template_id):
        template = self.get_object(template_id, request.user)
        if template is None:
            return Response({"detail": "template does not exist"}, status=status.HTTP_404_NOT_FOUND)

        serializer = WorkoutTemplateSerializer(template)
        return Response(serializer.data, status=status.HTTP_200_OK)

    # /templates/{template_id}/
    def patch(self, request, template_id):
        template = self.get_object(template_id, request.user)
        if template is None:
            return Response({"detail": "template does not exist"}, status=status.HTTP_404_NOT_FOUND)

        serializer = WorkoutTemplateSerializer(template, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    # /templates/{template_id}/
    def delete(self, request, template_id):
        template = self.get_object(template_id, request.user)
        if template is None:
            return Response({"detail": "template does not exist"}, status=status.HTTP_404_NOT_FOUND)

        template.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class WorkoutTemplateExerciseListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get_template(self, template_id, user):
        try:
            return WorkoutTemplate.objects.get(id=template_id, user=user)
        except WorkoutTemplate.DoesNotExist:
            return None

    # /templates/{template_id}/exercises/
    def post(self, request, template_id):
        template = self.get_template(template_id, request.user)
        if template is None:
            return Response({"detail": "template does not exist"}, status=status.HTTP_404_NOT_FOUND)

        serializer = WorkoutTemplateExerciseSerializer(data=request.data)
        if serializer.is_valid():
            order = template.template_exercises.count()
            try:
                serializer.save(template=template, order=order)
            except IntegrityError:
                return Response({"detail": "exercise already in template"}, status=status.HTTP_400_BAD_REQUEST)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class WorkoutTemplateExerciseDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get_object(self, template_id, exercise_id, user):
        try:
            return WorkoutTemplateExercise.objects.get(
                exercise__id=exercise_id,
                template__id=template_id,
                template__user=user
            )
        except WorkoutTemplateExercise.DoesNotExist:
            return None

    # /templates/{template_id}/exercises/{exercise_id}/
    def patch(self, request, template_id, exercise_id):
        template_exercise = self.get_object(template_id, exercise_id, request.user)
        if template_exercise is None:
            return Response({"detail": "not found"}, status=status.HTTP_404_NOT_FOUND)

        serializer = WorkoutTemplateExerciseSerializer(template_exercise, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    # /templates/{template_id}/exercises/{exercise_id}/
    def delete(self, request, template_id, exercise_id):
        template_exercise = self.get_object(template_id, exercise_id, request.user)
        if template_exercise is None:
            return Response({"detail": "not found"}, status=status.HTTP_404_NOT_FOUND)

        template_exercise.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class ExerciseProgressView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, exercise_id):
        try:
            exercise = Exercise.objects.get(id=exercise_id)
        except Exercise.DoesNotExist:
            return Response({"detail": "exercise not found"}, status=status.HTTP_404_NOT_FOUND)

        sets = (
            Set.objects
            .filter(
                session_exercise__exercise_id=exercise_id,
                session_exercise__session__user=request.user,
                set_type__in=['normal', 'failure'],
                is_completed=True,
                weight_kg__isnull=False,
                reps__isnull=False,
            )
            .select_related('session_exercise__session')
            .order_by('session_exercise__session__started_at')
        )

        session_map = {}
        for s in sets:
            session = s.session_exercise.session
            sid = str(session.id)
            if sid not in session_map:
                session_map[sid] = {
                    'date': session.started_at.date().isoformat(),
                    'session_name': session.name or session.started_at.strftime('%b %d'),
                    'sets': [],
                }
            session_map[sid]['sets'].append(s)

        history = []
        pr_weight = Decimal('0')
        total_sets_all = 0

        for data in session_map.values():
            s_sets = data['sets']
            max_weight = max(s.weight_kg for s in s_sets)
            volume = sum(s.weight_kg * s.reps for s in s_sets)
            best = max(s_sets, key=lambda s: (s.weight_kg, s.reps))
            pr_weight = max(pr_weight, max_weight)
            total_sets_all += len(s_sets)
            history.append({
                'date': data['date'],
                'session_name': data['session_name'],
                'max_weight_kg': float(max_weight),
                'total_volume_kg': float(volume),
                'total_sets': len(s_sets),
                'best_set_weight': float(best.weight_kg),
                'best_set_reps': best.reps,
            })

        return Response({
            'exercise': {
                'id': str(exercise.id),
                'name': exercise.name,
                'muscle_group': exercise.muscle_group,
            },
            'history': history,
            'pr_weight_kg': float(pr_weight) if pr_weight else None,
            'total_sessions': len(session_map),
            'total_sets': total_sets_all,
        })

