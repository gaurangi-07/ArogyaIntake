import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../utils/theme';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

// Screens
import { SplashScreen } from '../screens/SplashScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { HospitalDashboardScreen } from '../screens/HospitalDashboardScreen';
import { DataEntryScreen } from '../screens/DataEntryScreen';
import { SubmissionSuccessScreen } from '../screens/SubmissionSuccessScreen';
import { MyReportsScreen } from '../screens/MyReportsScreen';
import { ReportDetailScreen } from '../screens/ReportDetailScreen';
import { DistrictOfficerDashboardScreen } from '../screens/DistrictOfficerDashboardScreen';
import { SuperAdminDashboardScreen } from '../screens/SuperAdminDashboardScreen';
import { ManageHospitalsScreen } from '../screens/ManageHospitalsScreen';
import { AskSwasthyaSetuScreen } from '../screens/AskSwasthyaSetuScreen';
import { NotificationsScreen } from '../screens/NotificationsScreen';
import { ProfileScreen } from '../screens/ProfileScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// 1. Hospital Staff Bottom Tab Navigator
const HospitalTabNavigator = () => {
  const { t } = useLanguage();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textSecondary,
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: COLORS.border,
          height: 60,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
        tabBarIcon: ({ color, size, focused }) => {
          let iconName;
          if (route.name === 'HomeTab') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'AddReportTab') {
            iconName = focused ? 'add-circle' : 'add-circle-outline';
          } else if (route.name === 'ReportsTab') {
            iconName = focused ? 'document-text' : 'document-text-outline';
          } else if (route.name === 'ProfileTab') {
            iconName = focused ? 'person' : 'person-outline';
          }
          return <Ionicons name={iconName} size={22} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="HomeTab"
        component={HospitalDashboardScreen}
        options={{ tabBarLabel: t('tabHome') }}
      />
      <Tab.Screen
        name="AddReportTab"
        component={DataEntryScreen}
        options={{ tabBarLabel: t('tabAddReport') }}
      />
      <Tab.Screen
        name="ReportsTab"
        component={MyReportsScreen}
        options={{ tabBarLabel: t('tabReports') }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileScreen}
        options={{ tabBarLabel: t('tabProfile') }}
      />
    </Tab.Navigator>
  );
};

// 2. District Officer Bottom Tab Navigator
const DistrictTabNavigator = () => {
  const { t } = useLanguage();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textSecondary,
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: COLORS.border,
          height: 60,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
        tabBarIcon: ({ color, focused }) => {
          let iconName;
          if (route.name === 'DistrictHomeTab') {
            iconName = focused ? 'business' : 'business-outline';
          } else if (route.name === 'DistrictReportsTab') {
            iconName = focused ? 'document-text' : 'document-text-outline';
          } else if (route.name === 'DistrictNotifsTab') {
            iconName = focused ? 'notifications' : 'notifications-outline';
          } else if (route.name === 'DistrictProfileTab') {
            iconName = focused ? 'person' : 'person-outline';
          }
          return <Ionicons name={iconName} size={22} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="DistrictHomeTab"
        component={DistrictOfficerDashboardScreen}
        options={{ tabBarLabel: t('tabDistrict') }}
      />
      <Tab.Screen
        name="DistrictReportsTab"
        component={MyReportsScreen}
        options={{ tabBarLabel: t('tabReviewReports') }}
      />
      <Tab.Screen
        name="DistrictNotifsTab"
        component={NotificationsScreen}
        options={{ tabBarLabel: t('tabAlerts') }}
      />
      <Tab.Screen
        name="DistrictProfileTab"
        component={ProfileScreen}
        options={{ tabBarLabel: t('tabProfile') }}
      />
    </Tab.Navigator>
  );
};

// 3. Super Admin Bottom Tab Navigator
const AdminTabNavigator = () => {
  const { t } = useLanguage();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textSecondary,
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: COLORS.border,
          height: 60,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
        tabBarIcon: ({ color, focused }) => {
          let iconName;
          if (route.name === 'AdminHomeTab') {
            iconName = focused ? 'speedometer' : 'speedometer-outline';
          } else if (route.name === 'AdminHospitalsTab') {
            iconName = focused ? 'business' : 'business-outline';
          } else if (route.name === 'AdminReportsTab') {
            iconName = focused ? 'document-text' : 'document-text-outline';
          } else if (route.name === 'AdminNotifsTab') {
            iconName = focused ? 'notifications' : 'notifications-outline';
          } else if (route.name === 'AdminProfileTab') {
            iconName = focused ? 'person' : 'person-outline';
          }
          return <Ionicons name={iconName} size={22} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="AdminHomeTab"
        component={SuperAdminDashboardScreen}
        options={{ tabBarLabel: t('tabStateUt') }}
      />
      <Tab.Screen
        name="AdminHospitalsTab"
        component={ManageHospitalsScreen}
        options={{ tabBarLabel: t('tabHospitals') }}
      />
      <Tab.Screen
        name="AdminReportsTab"
        component={MyReportsScreen}
        options={{ tabBarLabel: t('tabReports') }}
      />
      <Tab.Screen
        name="AdminNotifsTab"
        component={NotificationsScreen}
        options={{ tabBarLabel: t('tabAlerts') }}
      />
      <Tab.Screen
        name="AdminProfileTab"
        component={ProfileScreen}
        options={{ tabBarLabel: t('tabProfile') }}
      />
    </Tab.Navigator>
  );
};

// Root Stack Navigator
export const AppNavigator = () => {
  const { user } = useAuth();

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!user ? (
        // Auth Stack
        <>
          <Stack.Screen name="Splash" component={SplashScreen} />
          <Stack.Screen name="Login" component={LoginScreen} />
        </>
      ) : (
        // Authenticated Stack based on Role
        <>
          {user.role === 'HOSPITAL_STAFF' && (
            <Stack.Screen name="HospitalRoot" component={HospitalTabNavigator} />
          )}
          {user.role === 'DISTRICT_OFFICER' && (
            <Stack.Screen name="DistrictRoot" component={DistrictTabNavigator} />
          )}
          {user.role === 'SUPER_ADMIN' && (
            <Stack.Screen name="AdminRoot" component={AdminTabNavigator} />
          )}

          {/* Shared Stack Screens */}
          <Stack.Screen name="ReportDetail" component={ReportDetailScreen} />
          <Stack.Screen name="SubmissionSuccess" component={SubmissionSuccessScreen} />
          <Stack.Screen name="Notifications" component={NotificationsScreen} />
          <Stack.Screen name="DataEntry" component={DataEntryScreen} />
          <Stack.Screen name="ManageHospitals" component={ManageHospitalsScreen} />
          <Stack.Screen name="AskSwasthyaSetu" component={AskSwasthyaSetuScreen} />
        </>
      )}
    </Stack.Navigator>
  );
};
