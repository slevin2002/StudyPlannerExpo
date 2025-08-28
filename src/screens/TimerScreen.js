import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Vibration,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

const TimerScreen = () => {
  const [timeLeft, setTimeLeft] = useState(25 * 60); // 25 minutes in seconds
  const [isRunning, setIsRunning] = useState(false);
  const [isBreak, setIsBreak] = useState(false);
  const [sessionCount, setSessionCount] = useState(0);
  const [totalSessions, setTotalSessions] = useState(0);
  const [dayStreak, setDayStreak] = useState(0);
  const [totalStudyTime, setTotalStudyTime] = useState(0);

  const intervalRef = useRef(null);

  useEffect(() => {
    loadStats();
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  const loadStats = async () => {
    try {
      const streak = (await AsyncStorage.getItem("dayStreak")) || "0";
      const studyTime = (await AsyncStorage.getItem("totalStudyTime")) || "0";
      const sessions = (await AsyncStorage.getItem("totalSessions")) || "0";

      setDayStreak(parseInt(streak));
      setTotalStudyTime(parseInt(studyTime));
      setTotalSessions(parseInt(sessions));
    } catch (error) {
      console.error("Error loading stats:", error);
    }
  };

  const saveStats = async (newStudyTime, newSessions) => {
    try {
      await AsyncStorage.setItem("totalStudyTime", newStudyTime.toString());
      await AsyncStorage.setItem("totalSessions", newSessions.toString());

      // Update day streak
      const today = new Date().toDateString();
      const lastStudyDate = await AsyncStorage.getItem("lastStudyDate");

      if (lastStudyDate !== today) {
        const newStreak = dayStreak + 1;
        await AsyncStorage.setItem("dayStreak", newStreak.toString());
        await AsyncStorage.setItem("lastStudyDate", today);
        setDayStreak(newStreak);
      }

      setTotalStudyTime(newStudyTime);
      setTotalSessions(newSessions);
    } catch (error) {
      console.error("Error saving stats:", error);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs
      .toString()
      .padStart(2, "0")}`;
  };

  const startTimer = () => {
    if (intervalRef.current) return;

    setIsRunning(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    intervalRef.current = setInterval(() => {
      setTimeLeft((prevTime) => {
        if (prevTime <= 1) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
          handleTimerComplete();
          return 0;
        }
        return prevTime - 1;
      });
    }, 1000);
  };

  const pauseTimer = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setIsRunning(false);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const resetTimer = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setIsRunning(false);
    setIsBreak(false);
    setTimeLeft(25 * 60);
    setSessionCount(0);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  };

  const handleTimerComplete = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Vibration.vibrate(1000);

    if (!isBreak) {
      // Work session completed
      const newSessions = totalSessions + 1;
      const newStudyTime = totalStudyTime + 25; // 25 minutes
      saveStats(newStudyTime, newSessions);

      setSessionCount((prev) => prev + 1);
      setIsBreak(true);
      setTimeLeft(5 * 60); // 5 minute break

      Alert.alert(
        "Work Session Complete! 🎉",
        "Great job! Take a 5-minute break.",
        [{ text: "OK" }]
      );
    } else {
      // Break completed
      setIsBreak(false);
      setTimeLeft(25 * 60); // Back to 25 minutes

      Alert.alert("Break Complete! 💪", "Ready for the next work session?", [
        { text: "OK" },
      ]);
    }
  };

  const skipBreak = () => {
    setIsBreak(false);
    setTimeLeft(25 * 60);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Timer Display */}
        <View style={styles.timerContainer}>
          <Text style={styles.timerLabel}>
            {isBreak ? "Break Time" : "Work Time"}
          </Text>
          <Text style={styles.timerText}>{formatTime(timeLeft)}</Text>
          <Text style={styles.sessionInfo}>
            Session {sessionCount + 1} • Total: {totalSessions}
          </Text>
        </View>

        {/* Controls */}
        <View style={styles.controlsContainer}>
          {!isRunning ? (
            <TouchableOpacity style={styles.startButton} onPress={startTimer}>
              <Ionicons name="play" size={32} color="white" />
              <Text style={styles.buttonText}>Start</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.pauseButton} onPress={pauseTimer}>
              <Ionicons name="pause" size={32} color="white" />
              <Text style={styles.buttonText}>Pause</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity style={styles.resetButton} onPress={resetTimer}>
            <Ionicons name="refresh" size={24} color="#666" />
            <Text style={styles.resetButtonText}>Reset</Text>
          </TouchableOpacity>
        </View>

        {/* Break Skip Button */}
        {isBreak && !isRunning && (
          <TouchableOpacity style={styles.skipButton} onPress={skipBreak}>
            <Ionicons name="fast-forward" size={20} color="#4CAF50" />
            <Text style={styles.skipButtonText}>Skip Break</Text>
          </TouchableOpacity>
        )}

        {/* Stats */}
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Ionicons name="flame" size={20} color="#FF6B35" />
            <Text style={styles.statText}>{dayStreak} day streak</Text>
          </View>
          <View style={styles.statItem}>
            <Ionicons name="time" size={20} color="#4CAF50" />
            <Text style={styles.statText}>{totalStudyTime} min total</Text>
          </View>
        </View>

        {/* Pomodoro Info */}
        <View style={styles.infoContainer}>
          <Text style={styles.infoTitle}>Pomodoro Technique</Text>
          <Text style={styles.infoText}>
            Work for 25 minutes, then take a 5-minute break. After 4 sessions,
            take a longer 15-minute break.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  timerContainer: {
    alignItems: "center",
    marginBottom: 40,
  },
  timerLabel: {
    fontSize: 18,
    color: "#666",
    marginBottom: 10,
  },
  timerText: {
    fontSize: 72,
    fontWeight: "bold",
    color: "#4CAF50",
    fontFamily: "monospace",
  },
  sessionInfo: {
    fontSize: 16,
    color: "#666",
    marginTop: 10,
  },
  controlsContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 30,
  },
  startButton: {
    backgroundColor: "#4CAF50",
    paddingHorizontal: 40,
    paddingVertical: 15,
    borderRadius: 25,
    flexDirection: "row",
    alignItems: "center",
    marginRight: 20,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  pauseButton: {
    backgroundColor: "#FF9800",
    paddingHorizontal: 40,
    paddingVertical: 15,
    borderRadius: 25,
    flexDirection: "row",
    alignItems: "center",
    marginRight: 20,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  buttonText: {
    color: "white",
    fontSize: 18,
    fontWeight: "bold",
    marginLeft: 8,
  },
  resetButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
  },
  resetButtonText: {
    color: "#666",
    fontSize: 16,
    marginLeft: 5,
  },
  skipButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "white",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    marginBottom: 30,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
    elevation: 3,
  },
  skipButtonText: {
    color: "#4CAF50",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 5,
  },
  statsContainer: {
    flexDirection: "row",
    marginBottom: 30,
  },
  statItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "white",
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 20,
    marginHorizontal: 10,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
    elevation: 3,
  },
  statText: {
    color: "#333",
    fontSize: 14,
    fontWeight: "600",
    marginLeft: 5,
  },
  infoContainer: {
    backgroundColor: "white",
    padding: 20,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 10,
  },
  infoText: {
    fontSize: 14,
    color: "#666",
    lineHeight: 20,
    textAlign: "center",
  },
});

export default TimerScreen;
