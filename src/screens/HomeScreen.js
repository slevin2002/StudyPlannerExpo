import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";

const HomeScreen = ({ navigation }) => {
  const [stats, setStats] = useState({
    dayStreak: 0,
    totalStudyTime: 0,
    todayTasks: 0,
    completedTasks: 0,
  });

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const dayStreak = (await AsyncStorage.getItem("dayStreak")) || "0";
      const totalStudyTime =
        (await AsyncStorage.getItem("totalStudyTime")) || "0";
      const tasks = (await AsyncStorage.getItem("tasks")) || "[]";
      const parsedTasks = JSON.parse(tasks);

      const today = new Date().toDateString();
      const todayTasks = parsedTasks.filter(
        (task) => new Date(task.date).toDateString() === today
      );

      const completedTasks = todayTasks.filter((task) => task.completed);

      setStats({
        dayStreak: parseInt(dayStreak),
        totalStudyTime: parseInt(totalStudyTime),
        todayTasks: todayTasks.length,
        completedTasks: completedTasks.length,
      });
    } catch (error) {
      console.error("Error loading stats:", error);
    }
  };

  const formatTime = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  const QuickActionButton = ({ icon, title, onPress, color = "#4CAF50" }) => (
    <TouchableOpacity
      style={[styles.quickActionButton, { backgroundColor: color }]}
      onPress={onPress}
    >
      <Ionicons name={icon} size={24} color="white" />
      <Text style={styles.quickActionText}>{title}</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Study Planner</Text>
          <Text style={styles.headerSubtitle}>Your learning companion</Text>
        </View>

        {/* Stats Cards */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Ionicons name="flame" size={24} color="#FF6B35" />
            <Text style={styles.statNumber}>{stats.dayStreak}</Text>
            <Text style={styles.statLabel}>Day Streak</Text>
          </View>

          <View style={styles.statCard}>
            <Ionicons name="time" size={24} color="#4CAF50" />
            <Text style={styles.statNumber}>
              {formatTime(stats.totalStudyTime)}
            </Text>
            <Text style={styles.statLabel}>Total Study Time</Text>
          </View>
        </View>

        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Ionicons name="list" size={24} color="#2196F3" />
            <Text style={styles.statNumber}>{stats.todayTasks}</Text>
            <Text style={styles.statLabel}>Today's Tasks</Text>
          </View>

          <View style={styles.statCard}>
            <Ionicons name="checkmark-circle" size={24} color="#4CAF50" />
            <Text style={styles.statNumber}>{stats.completedTasks}</Text>
            <Text style={styles.statLabel}>Completed</Text>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.quickActionsContainer}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.quickActionsGrid}>
            <QuickActionButton
              icon="timer"
              title="Start Timer"
              onPress={() => navigation.navigate("Timer")}
              color="#4CAF50"
            />
            <QuickActionButton
              icon="add-circle"
              title="Add Task"
              onPress={() => navigation.navigate("Planner")}
              color="#2196F3"
            />
            <QuickActionButton
              icon="document-text"
              title="New Note"
              onPress={() => navigation.navigate("Notes")}
              color="#FF9800"
            />
            <QuickActionButton
              icon="card"
              title="Flashcards"
              onPress={() => navigation.navigate("Flashcards")}
              color="#E91E63"
            />
          </View>
        </View>

        {/* Study Tools */}
        <View style={styles.studyToolsContainer}>
          <Text style={styles.sectionTitle}>Study Tools</Text>
          <View style={styles.studyToolsGrid}>
            <QuickActionButton
              icon="help-circle"
              title="Take Quiz"
              onPress={() => navigation.navigate("Quiz")}
              color="#9C27B0"
            />
            <QuickActionButton
              icon="language"
              title="Grammar"
              onPress={() => navigation.navigate("Grammar")}
              color="#FF5722"
            />
            <QuickActionButton
              icon="settings"
              title="Settings"
              onPress={() => navigation.navigate("Settings")}
              color="#607D8B"
            />
          </View>
        </View>

        {/* Motivational Quote */}
        <View style={styles.quoteContainer}>
          <Text style={styles.quoteText}>
            "The only way to do great work is to love what you do."
          </Text>
          <Text style={styles.quoteAuthor}>- Steve Jobs</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  scrollView: {
    flex: 1,
  },
  header: {
    backgroundColor: "#4CAF50",
    padding: 20,
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "bold",
    color: "white",
    marginBottom: 5,
  },
  headerSubtitle: {
    fontSize: 16,
    color: "rgba(255, 255, 255, 0.8)",
  },
  statsContainer: {
    flexDirection: "row",
    padding: 15,
    gap: 15,
  },
  statCard: {
    flex: 1,
    backgroundColor: "white",
    padding: 20,
    borderRadius: 12,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: "bold",
    marginTop: 8,
    color: "#333",
  },
  statLabel: {
    fontSize: 14,
    color: "#666",
    marginTop: 4,
    textAlign: "center",
  },
  quickActionsContainer: {
    padding: 20,
  },
  studyToolsContainer: {
    padding: 20,
    paddingTop: 0,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 15,
    color: "#333",
  },
  quickActionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 15,
  },
  studyToolsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 15,
  },
  quickActionButton: {
    width: "47%",
    padding: 20,
    borderRadius: 12,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  quickActionText: {
    color: "white",
    fontSize: 14,
    fontWeight: "600",
    marginTop: 8,
    textAlign: "center",
  },
  quoteContainer: {
    backgroundColor: "white",
    margin: 20,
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
  quoteText: {
    fontSize: 16,
    fontStyle: "italic",
    color: "#333",
    textAlign: "center",
    lineHeight: 24,
  },
  quoteAuthor: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    marginTop: 10,
    fontWeight: "600",
  },
});

export default HomeScreen;
