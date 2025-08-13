import React, { useState } from 'react';
import { View, Text, Platform } from 'react-native'; 
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import SidebarLayout from './SidebarLayout';
import TabLayout from './TabLayout';
import SignInScreen from './SignIn';
import CarDetail from './CarDetail';
import AddCategoryScreen from './AddCategory';
import Driver from './Drivers';
import Tracker from './Tracker';

const Stack = createStackNavigator();

const App = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const handleLogin = () => {
    setIsLoggedIn(true);
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
  };

  return (
    <NavigationContainer>
      <Stack.Navigator>
        {isLoggedIn ? (
          <>
            <Stack.Screen 
              name="Home" 
              options={{ headerShown: false }}
            >
              {(props) => (
                Platform.OS === 'web' ? (
                  <SidebarLayout {...props} onLogout={handleLogout} />
                ) : (
                  <TabLayout {...props} onLogout={handleLogout} />
                )
              )}
            </Stack.Screen>
            <Stack.Screen 
              name="CarDetail" 
              component={CarDetail} 
              options={{ title: 'Car Details' }}
            />
            <Stack.Screen 
              name="AddCategory" 
              component={AddCategoryScreen} 
              options={{ title: 'Add New Car' }}
            />
            <Stack.Screen 
              name="Drivers" 
              component={Driver} 
              options={{ title: 'Drivers' }}
            />
            <Stack.Screen 
              name="Track" 
              component={Tracker} 
              options={{ title: 'Tracker' }}
            />
          </>
        ) : (
          <Stack.Screen name="SignIn" options={{ headerShown: false }}>
            {(props) => <SignInScreen {...props} onLogin={handleLogin} />}
          </Stack.Screen>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default App;