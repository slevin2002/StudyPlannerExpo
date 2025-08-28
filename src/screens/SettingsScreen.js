import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { quickConfigure } from "../../configure-api";

const SettingsScreen = ({ navigation }) => {
  const [settings, setSettings] = useState({
    notifications: true,
    sound: true,
    vibration: true,
    autoStart: false,
  });
  const [stats, setStats] = useState({
    totalStudyTime: 0,
    totalSessions: 0,
    dayStreak: 0,
    totalTasks: 0,
    completedTasks: 0,
    totalNotes: 0,
  });

  useEffect(() => {
    loadSettings();
    loadStats();
  }, []);

  const loadSettings = async () => {
    try {
      const savedSettings = await AsyncStorage.getItem("settings");
      if (savedSettings) {
        setSettings(JSON.parse(savedSettings));
      }
    } catch (error) {
      console.error("Error loading settings:", error);
    }
  };

  const saveSettings = async (newSettings) => {
    try {
      await AsyncStorage.setItem("settings", JSON.stringify(newSettings));
      setSettings(newSettings);
    } catch (error) {
      console.error("Error saving settings:", error);
    }
  };

  const loadStats = async () => {
    try {
      const totalStudyTime =
        (await AsyncStorage.getItem("totalStudyTime")) || "0";
      const totalSessions =
        (await AsyncStorage.getItem("totalSessions")) || "0";
      const dayStreak = (await AsyncStorage.getItem("dayStreak")) || "0";
      const tasks = (await AsyncStorage.getItem("tasks")) || "[]";
      const notes = (await AsyncStorage.getItem("notes")) || "[]";

      const parsedTasks = JSON.parse(tasks);
      const parsedNotes = JSON.parse(notes);

      setStats({
        totalStudyTime: parseInt(totalStudyTime),
        totalSessions: parseInt(totalSessions),
        dayStreak: parseInt(dayStreak),
        totalTasks: parsedTasks.length,
        completedTasks: parsedTasks.filter((task) => task.completed).length,
        totalNotes: parsedNotes.length,
      });
    } catch (error) {
      console.error("Error loading stats:", error);
    }
  };

  const toggleSetting = (key) => {
    const newSettings = { ...settings, [key]: !settings[key] };
    saveSettings(newSettings);
  };

  const clearAllData = () => {
    Alert.alert(
      "Clear All Data",
      "This will permanently delete all your data including tasks, notes, and statistics. This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear All",
          style: "destructive",
          onPress: async () => {
            try {
              await AsyncStorage.multiRemove([
                "tasks",
                "notes",
                "totalStudyTime",
                "totalSessions",
                "dayStreak",
                "lastStudyDate",
                "settings",
              ]);
              Alert.alert("Success", "All data has been cleared.");
              loadStats();
            } catch (error) {
              console.error("Error clearing data:", error);
              Alert.alert("Error", "Failed to clear data.");
            }
          },
        },
      ]
    );
  };

  const formatTime = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  const SettingItem = ({
    icon,
    title,
    subtitle,
    value,
    onPress,
    type = "toggle",
  }) => (
    <TouchableOpacity style={styles.settingItem} onPress={onPress}>
      <View style={styles.settingIcon}>
        <Ionicons name={icon} size={24} color="#4CAF50" />
      </View>
      <View style={styles.settingContent}>
        <Text style={styles.settingTitle}>{title}</Text>
        {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
      </View>
      {type === "toggle" ? (
        <Switch
          value={value}
          onValueChange={onPress}
          trackColor={{ false: "#ddd", true: "#4CAF50" }}
          thumbColor={value ? "#fff" : "#f4f3f4"}
        />
      ) : (
        <Ionicons name="chevron-forward" size={20} color="#ccc" />
      )}
    </TouchableOpacity>
  );

  const StatCard = ({ icon, title, value, color = "#4CAF50" }) => (
    <View style={styles.statCard}>
      <View style={[styles.statIcon, { backgroundColor: color }]}>
        <Ionicons name={icon} size={24} color="white" />
      </View>
      <View style={styles.statContent}>
        <Text style={styles.statValue}>{value}</Text>
        <Text style={styles.statTitle}>{title}</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {/* Statistics Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your Statistics</Text>
          <View style={styles.statsGrid}>
            <StatCard
              icon="time"
              title="Total Study Time"
              value={formatTime(stats.totalStudyTime)}
              color="#4CAF50"
            />
            <StatCard
              icon="timer"
              title="Sessions"
              value={stats.totalSessions}
              color="#2196F3"
            />
            <StatCard
              icon="flame"
              title="Day Streak"
              value={stats.dayStreak}
              color="#FF6B35"
            />
            <StatCard
              icon="list"
              title="Tasks"
              value={`${stats.completedTasks}/${stats.totalTasks}`}
              color="#FF9800"
            />
            <StatCard
              icon="document-text"
              title="Notes"
              value={stats.totalNotes}
              color="#9C27B0"
            />
            <StatCard
              icon="checkmark-circle"
              title="Completion Rate"
              value={
                stats.totalTasks > 0
                  ? `${Math.round(
                      (stats.completedTasks / stats.totalTasks) * 100
                    )}%`
                  : "0%"
              }
              color="#4CAF50"
            />
          </View>
        </View>

        {/* App Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>App Settings</Text>
          <View style={styles.settingsContainer}>
            <SettingItem
              icon="notifications"
              title="Notifications"
              subtitle="Get notified when timer completes"
              value={settings.notifications}
              onPress={() => toggleSetting("notifications")}
            />
            <SettingItem
              icon="volume-high"
              title="Sound"
              subtitle="Play sound when timer completes"
              value={settings.sound}
              onPress={() => toggleSetting("sound")}
            />
            <SettingItem
              icon="phone-portrait"
              title="Vibration"
              subtitle="Vibrate when timer completes"
              value={settings.vibration}
              onPress={() => toggleSetting("vibration")}
            />
            <SettingItem
              icon="play-circle"
              title="Auto-start Breaks"
              subtitle="Automatically start break timer"
              value={settings.autoStart}
              onPress={() => toggleSetting("autoStart")}
            />
          </View>
        </View>

        {/* AI Configuration */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>AI Configuration</Text>
          <View style={styles.settingsContainer}>
            <SettingItem
              icon="cloud"
              title="Cloud AI Settings"
              subtitle="Configure Cloud AI providers for grammar features"
              onPress={() => navigation.navigate("CloudAIConfig")}
              type="button"
            />
            <SettingItem
              icon="rocket"
              title="Quick Setup Google Cloud AI"
              subtitle="Automatically configure your Google Cloud API key"
              onPress={() => {
                Alert.alert(
                  "Quick Setup",
                  "This will configure your Google Cloud API key automatically. Continue?",
                  [
                    { text: "Cancel", style: "cancel" },
                    {
                      text: "Setup",
                      onPress: async () => {
                        try {
                          const success = await quickConfigure();
                          if (success) {
                            Alert.alert(
                              "✅ Setup Complete!",
                              "Your Google Cloud API key has been configured. You can now use AI-powered grammar features!"
                            );
                          } else {
                            Alert.alert(
                              "❌ Setup Failed",
                              "Failed to configure API key. Please try again."
                            );
                          }
                        } catch (error) {
                          Alert.alert(
                            "❌ Setup Error",
                            `Error: ${error.message}`
                          );
                        }
                      },
                    },
                  ]
                );
              }}
              type="button"
            />
          </View>
        </View>

        {/* Data Management */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Data Management</Text>
          <View style={styles.settingsContainer}>
            <SettingItem
              icon="trash"
              title="Clear All Data"
              subtitle="Delete all tasks, notes, and statistics"
              onPress={clearAllData}
              type="button"
            />
            <SettingItem
              icon="download"
              title="Export Data"
              subtitle="Export your data (Coming Soon)"
              onPress={() =>
                Alert.alert(
                  "Coming Soon",
                  "This feature will be available in a future update."
                )
              }
              type="button"
            />
            <SettingItem
              icon="upload"
              title="Import Data"
              subtitle="Import data from backup (Coming Soon)"
              onPress={() =>
                Alert.alert(
                  "Coming Soon",
                  "This feature will be available in a future update."
                )
              }
              type="button"
            />
          </View>
        </View>

        {/* App Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>App Information</Text>
          <View style={styles.settingsContainer}>
            <SettingItem
              icon="information-circle"
              title="Version"
              subtitle="1.0.0"
              onPress={() => {}}
              type="info"
            />
            <SettingItem
              icon="help-circle"
              title="Help & Support"
              subtitle="Get help and report issues"
              onPress={() =>
                Alert.alert(
                  "Help & Support",
                  "For support, please contact us at support@studyplanner.com"
                )
              }
              type="button"
            />
            <SettingItem
              icon="star"
              title="Rate App"
              subtitle="Rate us on the app store"
              onPress={() =>
                Alert.alert(
                  "Rate App",
                  "Thank you for using Study Planner! Please rate us on the app store."
                )
              }
              type="button"
            />
            <SettingItem
              icon="heart"
              title="About"
              subtitle="Learn more about Study Planner"
              onPress={() =>
                Alert.alert(
                  "About Study Planner",
                  "Study Planner is a comprehensive app designed to help students manage their study time effectively using the Pomodoro Technique, organize tasks, and take notes."
                )
              }
              type="button"
            />
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Made with ❤️ for students</Text>
          <Text style={styles.footerSubtext}>Study Planner v1.0.0</Text>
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
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    marginHorizontal: 20,
    marginVertical: 15,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 15,
    gap: 10,
  },
  statCard: {
    width: "47%",
    backgroundColor: "white",
    padding: 15,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
    elevation: 3,
  },
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  statContent: {
    flex: 1,
  },
  statValue: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
  },
  statTitle: {
    fontSize: 12,
    color: "#666",
    marginTop: 2,
  },
  settingsContainer: {
    backgroundColor: "white",
    marginHorizontal: 20,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
    elevation: 3,
  },
  settingItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#f0f0f0",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 15,
  },
  settingContent: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
  settingSubtitle: {
    fontSize: 14,
    color: "#666",
    marginTop: 2,
  },
  footer: {
    alignItems: "center",
    padding: 30,
  },
  footerText: {
    fontSize: 16,
    color: "#666",
    marginBottom: 5,
  },
  footerSubtext: {
    fontSize: 14,
    color: "#999",
  },
});

export default SettingsScreen;
