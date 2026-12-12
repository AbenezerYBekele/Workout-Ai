// src/app/(tabs)/workout.jsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import {
  Dumbbell,
  CheckCircle2,
  Circle,
  Clock,
  RefreshCw,
  Flame,
  Sparkles,
} from 'lucide-react-native';
import { doc, getDoc, updateDoc } from 'firebase/firestore';

import { db } from '../../services/firebase';
import { useAuth } from '../../context/AuthContext';
import { useUserStore } from '../../store/useUserStore';
import { generateWorkoutPlan } from '../../services/aiService';
import { styles, COLORS } from '../../styles/workout.styles';

/**
 * Sub-component: Floating Rest Timer Banner
 */
const RestTimerBanner = ({ seconds, onSkip }) => {
  if (seconds <= 0) return null;
  return (
    <View style={styles.timerBanner}>
      <View style={styles.timerLeft}>
        <Clock color="#ffffff" size={20} />
        <Text style={styles.timerText}>Rest Timer: {seconds}s</Text>
      </View>
      <TouchableOpacity onPress={onSkip} activeOpacity={0.8}>
        <Text style={styles.timerSkip}>Skip</Text>
      </TouchableOpacity>
    </View>
  );
};

/**
 * Sub-component: Screen Header
 */
const WorkoutHeader = ({ summary, generating, onGenerate }) => (
  <View style={styles.headerRow}>
    <View>
      <Text style={styles.headerTitle}>AI Workout Coach 🏋️‍♂️</Text>
      <Text style={styles.headerSubtitle} numberOfLines={1}>
        {summary || 'Tailored to your personal fitness goal'}
      </Text>
    </View>

    <TouchableOpacity
      style={styles.generateBtn}
      onPress={onGenerate}
      disabled={generating}
      activeOpacity={0.8}
    >
      {generating ? (
        <ActivityIndicator color={COLORS.primary} size="small" />
      ) : (
        <>
          <Sparkles color={COLORS.primary} size={16} />
          <Text style={styles.generateBtnText}>Regenerate</Text>
        </>
      )}
    </TouchableOpacity>
  </View>
);

/**
 * Sub-component: Empty State View
 */
const EmptyWorkoutPlan = ({ generating, onGenerate }) => (
  <View style={styles.emptyBox}>
    <Dumbbell color={COLORS.textMuted} size={48} />
    <Text style={styles.emptyTitle}>No Workout Plan Found</Text>
    <Text style={styles.emptySubtitle}>
      Generate your personalized AI routine based on your onboarding preferences.
    </Text>
    <TouchableOpacity
      style={styles.primaryGenerateBtn}
      onPress={onGenerate}
      disabled={generating}
      activeOpacity={0.8}
    >
      <Sparkles color={COLORS.textPrimary} size={20} />
      <Text style={styles.primaryGenerateBtnText}>
        {generating ? 'Building Plan...' : 'Generate AI Workout'}
      </Text>
    </TouchableOpacity>
  </View>
);

/**
 * Sub-component: Day Selector Horizontal Tabs
 */
const DaySelectorTabs = ({ days, selectedIndex, onSelectDay }) => (
  <ScrollView
    horizontal
    showsHorizontalScrollIndicator={false}
    style={styles.dayScroll}
  >
    {days.map((day, idx) => {
      const isActive = selectedIndex === idx;
      return (
        <TouchableOpacity
          key={idx}
          style={[styles.dayTab, isActive && styles.dayTabActive]}
          onPress={() => onSelectDay(idx)}
          activeOpacity={0.8}
        >
          <Text style={[styles.dayTabText, isActive && styles.dayTabTextActive]}>
            {day.day}
          </Text>
        </TouchableOpacity>
      );
    })}
  </ScrollView>
);

/**
 * Sub-component: Target Focus Banner
 */
const TargetFocusBanner = ({ title, durationMinutes }) => (
  <View style={styles.focusBanner}>
    <View>
      <Text style={styles.focusLabel}>Target Focus</Text>
      <Text style={styles.focusTitle}>{title || 'Full Body'}</Text>
    </View>
    <View style={styles.focusDurationBox}>
      <Flame color={COLORS.orangeText} size={16} />
      <Text style={styles.focusDurationText}>
        {durationMinutes || 45} mins
      </Text>
    </View>
  </View>
);

/**
 * Sub-component: Exercise List Card
 */
const ExerciseCard = ({
  exercise,
  isSwapped,
  onToggleCompletion,
  onToggleAlternative,
  onStartRest,
}) => {
  const displayName = isSwapped
    ? exercise.alternativeExercise || exercise.name
    : exercise.name;

  return (
    <View style={[styles.exerciseCard, exercise.completed && styles.exerciseCardCompleted]}>
      <View style={styles.exerciseHeaderRow}>
        <TouchableOpacity
          style={styles.exerciseCheckRow}
          onPress={onToggleCompletion}
          activeOpacity={0.8}
        >
          {exercise.completed ? (
            <CheckCircle2 color={COLORS.emeraldText} size={22} />
          ) : (
            <Circle color={COLORS.textMuted} size={22} />
          )}
          <Text
            style={[
              styles.exerciseName,
              exercise.completed && styles.exerciseNameCompleted,
            ]}
          >
            {displayName}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.swapBtn}
          onPress={onToggleAlternative}
          activeOpacity={0.8}
        >
          <RefreshCw color={COLORS.primary} size={12} />
          <Text style={styles.swapBtnText}>
            {isSwapped ? 'Original' : 'Swap'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.metricsRow}>
        <View style={[styles.metricBox, styles.metricBoxBorder]}>
          <Text style={styles.metricLabel}>Sets</Text>
          <Text style={styles.metricValue}>{exercise.sets}</Text>
        </View>

        <View style={[styles.metricBox, styles.metricBoxBorder]}>
          <Text style={styles.metricLabel}>Reps</Text>
          <Text style={styles.metricValue}>{exercise.reps}</Text>
        </View>

        <TouchableOpacity
          style={styles.timerMetricBox}
          onPress={() => onStartRest(exercise.restPeriodSecs || 60)}
          activeOpacity={0.8}
        >
          <Clock color={COLORS.primary} size={14} />
          <Text style={styles.timerMetricText}>
            {exercise.restPeriodSecs || 60}s
          </Text>
        </TouchableOpacity>
      </View>

      {exercise.instructions && (
        <Text style={styles.instructionsText}>
          💡 {exercise.instructions}
        </Text>
      )}
    </View>
  );
};

export default function WorkoutScreen() {
  const { user } = useAuth();
  const userProfile = useUserStore((state) => state.userProfile);

  const [workoutData, setWorkoutData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);

  const [timerSeconds, setTimerSeconds] = useState(0);
  const [showAlternative, setShowAlternative] = useState({});

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    const loadWorkoutPlan = async () => {
      setLoading(true);
      try {
        const docSnap = await getDoc(doc(db, 'users', user.uid, 'workouts', 'current_plan'));
        if (!cancelled && docSnap.exists()) setWorkoutData(docSnap.data());
      } catch (error) {
        console.error('Error loading workout plan:', error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadWorkoutPlan();
    return () => {
      cancelled = true;
    };
  }, [user]);

  // Rest timer: one interval while time remains; it stops itself at zero.
  const timerActive = timerSeconds > 0;
  useEffect(() => {
    if (!timerActive) return;
    const interval = setInterval(() => {
      setTimerSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [timerActive]);

  const handleGenerateWorkout = async () => {
    if (!userProfile) {
      Alert.alert('Error', 'User profile not found.');
      return;
    }

    setGenerating(true);
    try {
      const plan = await generateWorkoutPlan(user.uid, userProfile);
      setWorkoutData(plan);
      setSelectedDayIndex(0);
      setShowAlternative({});
      Alert.alert('Success 🎉', 'New personalized workout plan generated!');
    } catch (error) {
      console.error('Error generating workout:', error);
      Alert.alert('Generation Failed', 'Could not generate plan. Please try again.');
    } finally {
      setGenerating(false);
    }
  };

  const toggleExerciseCompletion = async (exerciseIndex) => {
    if (!workoutData) return;

    // Build a new plan immutably so React sees the change and the previous
    // state is still intact if the Firestore write fails and we roll back.
    const previous = workoutData;
    const workoutPlan = previous.workoutPlan.map((day, d) =>
      d !== selectedDayIndex
        ? day
        : {
            ...day,
            exercises: day.exercises.map((ex, e) =>
              e === exerciseIndex ? { ...ex, completed: !ex.completed } : ex
            ),
          }
    );

    setWorkoutData({ ...previous, workoutPlan });

    try {
      await updateDoc(doc(db, 'users', user.uid, 'workouts', 'current_plan'), { workoutPlan });
    } catch (error) {
      console.error('Error saving completion state:', error);
      setWorkoutData(previous);
      Alert.alert('Not saved', 'Could not save your progress. Check your connection.');
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={{ color: COLORS.textSecondary, marginTop: 12 }}>Loading workout plan...</Text>
      </View>
    );
  }

  const currentDay = workoutData?.workoutPlan?.[selectedDayIndex];

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <RestTimerBanner
          seconds={timerSeconds}
          onSkip={() => setTimerSeconds(0)}
        />

        <WorkoutHeader
          summary={workoutData?.summary}
          generating={generating}
          onGenerate={handleGenerateWorkout}
        />

        {!workoutData ? (
          <EmptyWorkoutPlan
            generating={generating}
            onGenerate={handleGenerateWorkout}
          />
        ) : (
          <>
            <DaySelectorTabs
              days={workoutData.workoutPlan}
              selectedIndex={selectedDayIndex}
              onSelectDay={(idx) => {
                setSelectedDayIndex(idx);
                setShowAlternative({});
              }}
            />

            <TargetFocusBanner
              title={currentDay?.title}
              durationMinutes={currentDay?.durationMinutes}
            />

            <View style={{ paddingBottom: 24 }}>
              {currentDay?.exercises.map((exercise, idx) => (
                <ExerciseCard
                  key={idx}
                  exercise={exercise}
                  isSwapped={showAlternative[idx]}
                  onToggleCompletion={() => toggleExerciseCompletion(idx)}
                  onToggleAlternative={() =>
                    setShowAlternative((prev) => ({
                      ...prev,
                      [idx]: !prev[idx],
                    }))
                  }
                  onStartRest={setTimerSeconds}
                />
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}