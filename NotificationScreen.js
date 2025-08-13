import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, Image, TouchableOpacity, Alert, ActivityIndicator, AppState } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import Toast from 'react-native-toast-message';

const API_URL = "https://car-rental-60102-default-rtdb.firebaseio.com";
const parseCustomDate = (dateString) => {
  if (!dateString) return null;

  const months = {
    Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5,
    Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11
  };

  const parts = dateString.split(' ');
  if (parts.length !== 3) return null;

  const day = parseInt(parts[0], 10);
  const month = months[parts[1]];
  const year = parseInt(parts[2], 10);

  if (isNaN(day) || isNaN(month) || isNaN(year)) return null;

  return new Date(year, month, day);
};


const NotificationScreen = () => {
  const [selectedTab, setSelectedTab] = useState('alerts');
  const [bookings, setBookings] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastChecked, setLastChecked] = useState(null);
  const appState = useRef(AppState.currentState);
  const [prevUnseenCounts, setPrevUnseenCounts] = useState({ alerts: 0, notifications: 0 });


  useEffect(() => {
  const fetchBookings = async () => {
  try {
    // 1. All bookings
    const response = await fetch(`${API_URL}/bookings.json`);
    const data = await response.json();

    // 2. All cars
    const responseCars = await fetch(`${API_URL}/cars.json`);
    const carsData = await responseCars.json();

    if (data) {
      const bookingList = Object.keys(data).map(key => {
      const carId = data[key].carId;
let imageUrl = 'https://via.placeholder.com/60';

if (carId && carsData && carsData[carId]) {
  const carData = carsData[carId];

  // Pehle mainImage dekho
  if (carData.mainImage) {
    imageUrl = carData.mainImage;
  }
  // Agar mainImage nahi to carImage dekho
  else if (carData.carImage) {
    imageUrl = carData.carImage;
  }
  // Agar base64 ho to wo
  else if (carData.carImageBase64) {
    imageUrl = `data:image/png;base64,${carData.carImageBase64}`;
  }
}

        return {
          id: key,
          ...data[key],
          bookingDate: data[key].bookingDate || data[key].startDate || 'Unknown',
          returnDate: data[key].returnDate || data[key].endDate || 'Unknown',
          notified: data[key].notified || false,
          seen: data[key].seen || false,
          returned: data[key].returned || false,
          carImageResolved: imageUrl
        };
      });

      setBookings(bookingList);
      processBookings(bookingList);
    }
    setLoading(false);
  } catch (error) {
    console.error("Error fetching bookings:", error);
    setLoading(false);
  }
};
   
    fetchBookings();
    const interval = setInterval(fetchBookings, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchGeofenceAlerts = async () => {
    try {
      const response = await fetch(`${API_URL}/geofence.json`);
      const data = await response.json();
      if (data) {
        const geofenceAlerts = Object.keys(data).map(key => ({
          id: key,
          ...data[key],
          type: 'Geofence Violation',
          isCritical: true,
          seen: false,
          timestamp: data[key].time
        }));
        setAlerts(prev => [...prev, ...geofenceAlerts]);
      }
    } catch (e) {
      console.error('Error fetching geofence alerts:', e);
    }
  };

  // Track app state
  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextAppState => {
      if (
        appState.current.match(/inactive|background/) &&
        nextAppState === 'active'
      ) {
        checkForNewNotifications();
      }
      appState.current = nextAppState;
    });

    return () => {
      subscription.remove();
    };
  }, [alerts, notifications]);

  const checkForNewNotifications = () => {
    const newAlerts = alerts.filter(a => !a.seen).length;
    const newNotifications = notifications.filter(n => !n.seen).length;

    if (newAlerts > prevUnseenCounts.alerts) {
      showToast('newAlert', newAlerts - prevUnseenCounts.alerts);
    }
    if (newNotifications > prevUnseenCounts.notifications) {
      showToast('newNotification', newNotifications - prevUnseenCounts.notifications);
    }

    setPrevUnseenCounts({
      alerts: newAlerts,
      notifications: newNotifications
    });
  };

  const showToast = (type, count) => {
    if (type === 'newAlert') {
      Toast.show({
        type: 'error',
        text1: `${count} new alert${count > 1 ? 's' : ''}`,
        text2: 'Tap to view urgent alerts',
        position: 'top',
        topOffset: 50,
        onPress: () => setSelectedTab('alerts')
      });
    } else if (type === 'newNotification') {
      Toast.show({
        type: 'success',
        text1: `${count} new notification${count > 1 ? 's' : ''}`,
        text2: 'Tap to view bookings',
        position: 'top',
        topOffset: 50,
        onPress: () => setSelectedTab('notifications')
      });
    }
  };

const processBookings = async (bookingList) => {
  const now = new Date();
  const allNotifications = [];
  const allAlerts = [];

  for (const booking of bookingList) {
    // Notifications
    if (booking.notified || !booking.notified) {
      allNotifications.push({
        id: booking.id,
        type: 'New Booking',
        carId: booking.carId || 'N/A',
        carName: booking.carName || 'Unknown Car',
        userName: booking.userName || 'Unknown User',
        bookingDate: booking.bookingDate,
        image: booking.carImageResolved,
        isCritical: false,
        seen: booking.seen,
        timestamp: booking.timestamp || new Date().toISOString()
      });
      if (!booking.notified) {
        await markAsNotified(booking.id);
      }
    }

    // Alerts
    if (!booking.returned) {
      const returnDate = parseCustomDate(booking.returnDate);
      if (returnDate.toString() !== "Invalid Date" && returnDate < now) {
        allAlerts.push({
          id: booking.id,
          type: 'Overdue Rental',
          carId: booking.carId || 'N/A',
          carName: booking.carName || 'Unknown Car',
          userName: booking.userName || 'Unknown User',
          bookingDate: booking.bookingDate,
          returnDate: booking.returnDate,
          totalPrice: booking.totalPrice || 0,
          image: booking.carImageResolved,
          isCritical: true,
          seen: booking.seen,
          timestamp: new Date().toISOString()
        });
      }
    }
  }

  setNotifications(allNotifications.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)));
  setAlerts(allAlerts.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)));
  setLastChecked(Date.now());
};

  const markAsNotified = async (bookingId) => {
    try {
      await fetch(`${API_URL}/bookings/${bookingId}.json`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notified: true })
      });
    } catch (error) {
      console.error("Error marking as notified:", error);
    }
  };

  const markAsResolved = async (alertId) => {
    try {
      await fetch(`${API_URL}/bookings/${alertId}.json`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ returned: true, seen: true })
      });
      setAlerts(prev => prev.map(alert => alert.id === alertId ? { ...alert, seen: true } : alert));
    } catch (error) {
      console.error("Error marking alert as resolved:", error);
    }
  };

  const markAsSeen = async (notificationId) => {
    try {
      await fetch(`${API_URL}/bookings/${notificationId}.json`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ seen: true })
      });
      if (selectedTab === 'alerts') {
        setAlerts(prev => prev.map(alert => alert.id === notificationId ? { ...alert, seen: true } : alert));
      } else {
        setNotifications(prev => prev.map(notification => notification.id === notificationId ? { ...notification, seen: true } : notification));
      }
    } catch (error) {
      console.error("Error marking notification as seen:", error);
    }
  };

  const deleteNotification = async (id) => {
  
  setAlerts(prev => prev.filter(a => a.id !== id));
  setNotifications(prev => prev.filter(n => n.id !== id));
};

const renderItem = ({ item }) => {
  const cardStyle = item.isCritical ? styles.criticalCard : styles.normalCard;
  const seenStyle = item.seen ? styles.seenItem : {};
  return (
    <View style={[styles.card, cardStyle, seenStyle]}>
      {item.image ? (
        <Image
          source={{ uri: item.image }}
          style={styles.image}
          resizeMode="cover"
        />
      ) : (
        <View
          style={[
            styles.image,
            {
              justifyContent: 'center',
              alignItems: 'center',
              backgroundColor: '#e0e0e0',
            },
          ]}
        >
          <Icon name="directions-car" size={28} color="#666" />
        </View>
      )}

      <View style={styles.details}>
        <View style={styles.headerRow}>
          <Text style={styles.title}>{item.type}</Text>
          {!item.seen && <View style={styles.unreadBadge} />}
        </View>
        <Text style={styles.info}>Car: {item.carName}</Text>
        <Text style={styles.info}>User: {item.userName}</Text>
        {item.returnDate && (
          <Text style={styles.info}>Due: {item.returnDate}</Text>
        )}
        <Text style={styles.timestamp}>
          {new Date(item.timestamp).toLocaleString()}
        </Text>
        {item.isCritical && (
          <View style={styles.criticalBadge}>
            <Text style={styles.criticalBadgeText}>URGENT</Text>
          </View>
        )}

        {/* Buttons */}
        <View style={{ flexDirection: 'row', marginTop: 10 }}>
          {item.isCritical && (
            <>
            
            
            </>
          )}
          <TouchableOpacity
            onPress={() => deleteNotification(item.id)}
            style={{
              backgroundColor: '#dc3545',
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 4,
            }}
          >
            <Text style={{ color: '#fff' }}>Delete</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};


  return (
    <View style={styles.container}>
      <Text style={styles.header}>Bookings & Alerts</Text>
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, selectedTab === 'alerts' && styles.activeTab]}
          onPress={() => setSelectedTab('alerts')}
        >
          <View style={styles.tabContent}>
            <Icon name="warning" size={24} color={selectedTab === 'alerts' ? '#fff' : '#ff4444'} />
            <Text style={[styles.tabText, selectedTab === 'alerts' && styles.activeTabText]}>
              Alerts ({alerts.filter(a => !a.seen).length})
            </Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, selectedTab === 'notifications' && styles.activeTab]}
          onPress={() => setSelectedTab('notifications')}
        >
          <View style={styles.tabContent}>
            <Icon name="notifications" size={24} color={selectedTab === 'notifications' ? '#fff' : '#4285f4'} />
            <Text style={[styles.tabText, selectedTab === 'notifications' && styles.activeTabText]}>
              Notifications ({notifications.filter(n => !n.seen).length})
            </Text>
          </View>
        </TouchableOpacity>
      </View>
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007bff" />
          <Text>Loading bookings...</Text>
        </View>
      ) : (
        <FlatList
          data={selectedTab === 'alerts' ? alerts : notifications}
          renderItem={renderItem}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContainer}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Icon name="notifications-off" size={40} color="#ccc" />
              <Text style={styles.emptyText}>No {selectedTab} found</Text>
            </View>
          }
        />
      )}
      <Toast />
    </View>
  );
};
const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#f7f9fc',
  },
  header: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
    color: '#333',
  },
  tabContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 16,
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 6,
    elevation: 3,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
    marginHorizontal: 4,
  },
  activeTab: {
    backgroundColor: '#007bff',
  },
  tabContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tabText: {
    fontSize: 16,
    marginLeft: 8,
    fontWeight: '500',
  },
  activeTabText: {
    color: '#fff',
  },
  listContainer: {
    paddingBottom: 20,
  },
  card: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 16,
    marginBottom: 12,
    backgroundColor: '#fff',
    elevation: 3,
  },
  seenItem: {
    opacity: 0.7,
    backgroundColor: '#f0f0f0',
  },
  normalCard: {
    borderLeftWidth: 6,
    borderLeftColor: '#4285f4',
  },
  criticalCard: {
    borderLeftWidth: 6,
    borderLeftColor: '#ff4444',
  },
  image: {
    width: 60,
    height: 60,
    borderRadius: 10,
    marginRight: 16,
  },
  details: {
    flex: 1,
    justifyContent: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  info: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  timestamp: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  criticalBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#ff4444',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginTop: 4,
  },
  criticalBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  unreadBadge: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#007bff',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    marginTop: 10,
  },
});

export default NotificationScreen;