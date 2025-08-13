import React from 'react';
import { Alert } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/MaterialIcons';
import Icon2 from 'react-native-vector-icons/FontAwesome5';

import HomeScreen from './Home';
import ChatScreen from './chat';
import NotificationScreen from './NotificationScreen';
import HistoryScreen from './HistoryScreen';
import DashboardScreen from './Dashboard';
import DriverScreen from './Drivers';

const Tab = createBottomTabNavigator();

const TabLayout = ({ onLogout }) => {
  const confirmLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to log out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Log Out', onPress: onLogout, style: 'destructive' }
      ]
    );
  };

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, size }) => {
          let iconName;

          switch (route.name) {
            case 'Home':
              iconName = 'home';
              break;
            case 'Chat':
              iconName = 'chat';
              break;
            case 'Notification':
              iconName = 'notifications';
              break;
            case 'History':
              iconName = 'history';
              break;
            case 'Dashboard':
              iconName = 'person';
              break;
            case 'Drivers':
              return <Icon2 name="car" size={size} color={color} />;
            case 'Logout':
              iconName = 'logout';
              break;
            default:
              iconName = 'circle';
          }

          return <Icon name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#fff',
        tabBarInactiveTintColor: '#b3b3b3',
        tabBarStyle: {
          backgroundColor: '#003366',
          borderTopWidth: 0,
        },
        headerShown: false,
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Chat" component={ChatScreen} />
      <Tab.Screen name="Notification" component={NotificationScreen} />
      <Tab.Screen name="History" component={HistoryScreen} />
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="Drivers" component={DriverScreen} />
      <Tab.Screen 
        name="Logout" 
        component={EmptyScreen}
        listeners={{
          tabPress: (e) => {
            e.preventDefault();
            confirmLogout();
          },
        }}
      />
    </Tab.Navigator>
  );
};

// Empty screen component for logout
function EmptyScreen() {
  return null;
}

export default TabLayout;