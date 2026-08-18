import React from 'react';
import {NavigationContainer} from '@react-navigation/native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {Text} from 'react-native';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {InventoryProvider} from './src/context/InventoryContext';
import InventoryScreen from './src/screens/InventoryScreen';
import StockMovementScreen from './src/screens/StockMovementScreen';

const Tab = createBottomTabNavigator();

const App = () => {
  return (
    <GestureHandlerRootView style={{flex: 1}}>
    <InventoryProvider>
      <NavigationContainer>
        <Tab.Navigator
          screenOptions={{
            headerShown: false,
            tabBarActiveTintColor: '#1A73E8',
            tabBarInactiveTintColor: '#9AA0A6',
            tabBarStyle: {
              backgroundColor: '#FFFFFF',
              borderTopColor: '#E8EAED',
              height: 60,
              paddingBottom: 8,
              paddingTop: 4,
            },
            tabBarLabelStyle: {
              fontSize: 11,
              fontWeight: '600',
            },
          }}>
          <Tab.Screen
            name="Inventory"
            component={InventoryScreen}
            options={{
              tabBarIcon: ({color, size}) => (
                <Text style={{fontSize: size, color}}>📦</Text>
              ),
            }}
          />
          <Tab.Screen
            name="Stock Movement"
            component={StockMovementScreen}
            options={{
              tabBarIcon: ({color, size}) => (
                <Text style={{fontSize: size, color}}>📋</Text>
              ),
            }}
          />
        </Tab.Navigator>
      </NavigationContainer>
    </InventoryProvider>
    </GestureHandlerRootView>
  );
};

export default App;
