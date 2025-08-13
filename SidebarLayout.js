import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, ScrollView } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';

import HomeScreen from './Home';
import ChatScreen from './chat';
import NotificationScreen from './NotificationScreen';
import DashboardScreen from './Dashboard';
import HistoryScreen from './HistoryScreen';
import Driver from './Drivers';

const SidebarLayout = ({ navigation, onLogout }) => {
  const [activeScreen, setActiveScreen] = useState('Home');

  const navigateToScreen = (screenName) => {
    setActiveScreen(screenName);
  };

  const renderScreen = () => {
    switch (activeScreen) {
      case 'Home':
        return <HomeScreen navigation={navigation} />;
      case 'Chat':
        return <ChatScreen />;
      case 'Notification':
        return <NotificationScreen />;
      case 'Driver':
        return <Driver />;
      case 'Dashboard':
        return <DashboardScreen />;
      case 'History':
        return <HistoryScreen />;
      default:
        return <HomeScreen navigation={navigation} />;
    }
  };

  const menuItems = [
    { name: 'Home', icon: 'home' },
    { name: 'Chat', icon: 'chat' },
    { name: 'Notification', icon: 'notifications' },
    { name: 'Driver', icon: 'person' },
    { name: 'Dashboard', icon: 'dashboard' },
    { name: 'History', icon: 'history' },
  ];

  return (
    <SafeAreaView style={styles.container}>
      {/* Sidebar */}
      <View style={styles.sidebar}>
        <View style={styles.sidebarHeader}>
          <Icon name="directions-car" size={24} color="#ffffff" />
        </View>

       <ScrollView
  contentContainerStyle={styles.scrollContainer}
  showsVerticalScrollIndicator={false}
  style={{ flex: 1 }}
>
  {menuItems.map(({ name, icon }) => (
    <TouchableOpacity
      key={name}
      activeOpacity={0.7}
      style={[
        styles.sidebarItem,
        activeScreen === name && styles.activeSidebarItem
      ]}
      onPress={() => navigateToScreen(name)}
    >
      <View style={styles.iconContainer}>
        <Icon
          name={icon}
          size={24}
          color={activeScreen === name ? '#ffffff' : '#b3b3b3'}
        />
      </View>
      <Text
        style={[
          styles.sidebarText,
          activeScreen === name && styles.activeSidebarText,
        ]}
      >
        {name}
      </Text>
    </TouchableOpacity>
  ))}
</ScrollView>


        {/* Logout Button placed at the bottom */}
        <View style={styles.logoutContainer}>
          <TouchableOpacity 
            style={styles.sidebarItem} 
            onPress={onLogout}
          >
            <View style={styles.iconContainer}>
              <Icon name="exit-to-app" size={24} color="#b3b3b3" />
            </View>
            <Text style={styles.sidebarText}>Logout</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Content */}
      <View style={styles.content}>{renderScreen()}</View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#f5f5f5',
  },
 sidebar: {
  width: 100,
  backgroundColor: '#2c3e50',
  justifyContent: 'space-between',
  flexDirection: 'column',
  height: '100vh', 
},

  scrollContainer: {
    flexGrow: 1,
    paddingTop: 20,
  },
  sidebarHeader: {
    paddingVertical: 20,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#34495e',
    color:"blue"
  },
  sidebarItem: {
    alignItems: 'center',
    paddingVertical: 12,
    marginVertical: 4,
    borderRadius: 8,
  },
  iconContainer: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  activeSidebarItem: {
    backgroundColor: '#3498db',
  },
  sidebarText: {
    fontSize: 9,
    color: '#b3b3b3',
    marginTop: 5,
    textAlign: 'center',
  },
  activeSidebarText: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  logoutContainer: {
    paddingBottom: 20,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#34495e',
  },
  content: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
});

export default SidebarLayout;