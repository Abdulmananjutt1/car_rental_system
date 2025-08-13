import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet, View, Dimensions, Text,
  TouchableOpacity, ActivityIndicator, Alert
} from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE, Circle, Polyline } from 'react-native-maps';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { Audio } from 'expo-av';
import erro__mp3 from "./assets/error.mp3"

const GEOFENCE_CENTER = {
  latitude: 32.1617,
  longitude: 74.1883,
};
const GEOFENCE_RADIUS =15000;

const API_KEY = 'DCC36827387560D9145EDC5130BBD69C';
const API_URL = `http://live.alphatrack.pk/api/api.php?api=user&ver=1.0&key=${API_KEY}&cmd=OBJECT_GET_LOCATIONS,*`;

const Tracker = () => {
  const mapRef = useRef(null);
  const trackingIntervalRef = useRef(null);

  const [vehicles, setVehicles] = useState([]);
  const [paths, setPaths] = useState({});
  const [loading, setLoading] = useState(true);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [mapType, setMapType] = useState('standard');
  const [cursorPosition, setCursorPosition] = useState(null);
  const [trackingEnabled, setTrackingEnabled] = useState(false);
  const [trackedVehicle, setTrackedVehicle] = useState(null);
  const [isTrackingActive, setIsTrackingActive] = useState(false);
  const [error, setError] = useState(null);
  const [lastUpdate, setLastUpdate] = useState('');
  const [geofenceAlertShown, setGeofenceAlertShown] = useState({});

  const getDistanceFromLatLonInMeters = (lat1, lon1, lat2, lon2) => {
    const R = 6371000;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 +
              Math.cos(lat1 * Math.PI / 180) *
              Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const playAlertSound = async () => {
    try {
      const { sound } = await Audio.Sound.createAsync(
        erro__mp3
      );
      await sound.playAsync();
    } catch (e) {
      console.log('Sound play failed:', e);
    }
  };

  const logGeofenceAlert = async (vehicle, distance) => {
    try {
      await fetch('https://car-rental-60102-default-rtdb.firebaseio.com/geofence.json', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          carId: vehicle.id,
          carName: vehicle.name,
          time: new Date().toISOString(),
          distance,
          lat: vehicle.coordinate.latitude,
          lng: vehicle.coordinate.longitude,
          status: 'violated'
        })
      });
    } catch (e) {
      console.error('Failed to log geofence alert', e);
    }
  };

  useEffect(() => {
    loadPathsFromStorage();
    fetchVehicleData();
    const dataInterval = setInterval(fetchVehicleData, 15000 );
    return () => {
      clearInterval(dataInterval);
      if (trackingIntervalRef.current) clearInterval(trackingIntervalRef.current);
    };
  }, []);

  useEffect(() => {
    if (trackingEnabled && trackedVehicle) {
      trackingIntervalRef.current = setInterval(() => {
        const vehicle = vehicles.find(v => v.id === trackedVehicle.id);
        if (vehicle) {
          setTrackedVehicle(vehicle);
          centerMapOnVehicle(vehicle);
        }
      }, 3000);
      setIsTrackingActive(true);
    } else {
      if (trackingIntervalRef.current) clearInterval(trackingIntervalRef.current);
      setIsTrackingActive(false);
    }
  }, [trackingEnabled, trackedVehicle, vehicles]);

  const savePathsToStorage = async (newPaths) => {
    try {
      await AsyncStorage.setItem('vehiclePaths', JSON.stringify(newPaths));
    } catch (e) {
      console.error('Failed to save paths', e);
    }
  };

  const loadPathsFromStorage = async () => {
    try {
      const savedPaths = await AsyncStorage.getItem('vehiclePaths');
      if (savedPaths) {
        setPaths(JSON.parse(savedPaths));
      }
    } catch (e) {
      console.error('Failed to load paths', e);
    }
  };

  const fetchVehicleData = async () => {
    try {
      setLoading(true);
      const response = await fetch(API_URL);
      const text = await response.text();
      let data = JSON.parse(text);
      console.log(data);

      if (data) {
        const newPaths = { ...paths };
        const updatedAlerts = { ...geofenceAlertShown };

        const vehicleData = Object.entries(data).map(([imei, vehicle]) => {
          const coordinate = {
            latitude: parseFloat(vehicle.lat),
            longitude: parseFloat(vehicle.lng),
          };

          const distance = getDistanceFromLatLonInMeters(
            coordinate.latitude,
            coordinate.longitude,
            GEOFENCE_CENTER.latitude,
            GEOFENCE_CENTER.longitude
          );

          if (distance > GEOFENCE_RADIUS && !updatedAlerts[imei]) {
            updatedAlerts[imei] = true;
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
            playAlertSound();
            Alert.alert('Geofence Alert', `${vehicle.name || `Vehicle ${imei}`} has exited Gujranwala!`);
            logGeofenceAlert({
              id: imei,
              name: vehicle.name || `Vehicle ${imei}`,
              coordinate
            }, distance);
          } else if (distance <= GEOFENCE_RADIUS) {
            updatedAlerts[imei] = false;
          }

          if (!newPaths[imei]) newPaths[imei] = [];
          newPaths[imei].push({
            ...coordinate,
            timestamp: vehicle.dt_server,
            speed: parseFloat(vehicle.speed),
          });

          return {
            id: imei,
            name: vehicle.name || `Vehicle ${imei}`,
            coordinate,
            speed: parseFloat(vehicle.speed),
            timestamp: vehicle.dt_server,
            ignition: vehicle.ignition,
            status: vehicle.status,
            address: vehicle.address || '',
          };
        });

        setVehicles(vehicleData);
        setPaths(newPaths);
        savePathsToStorage(newPaths);
        setGeofenceAlertShown(updatedAlerts);
        setLastUpdate(new Date().toLocaleTimeString());
        setError(null);

        if (selectedVehicle) {
          const updated = vehicleData.find(v => v.id === selectedVehicle.id);
          if (updated) setSelectedVehicle(updated);
        }

        if (trackingEnabled && trackedVehicle) {
          const updatedTracked = vehicleData.find(v => v.id === trackedVehicle.id);
          if (updatedTracked) setTrackedVehicle(updatedTracked);
        }
      }
    } catch (error) {
      console.error('Fetch error:', error);
      setError('Failed to fetch vehicle data.');
    } finally {
      setLoading(false);
    }
  };

  const centerMapOnVehicle = (vehicle) => {
    if (mapRef.current && vehicle) {
      mapRef.current.animateToRegion({
        ...vehicle.coordinate,
        latitudeDelta: 0.02,
        longitudeDelta: 0.02,
      }, 1000);
    }
  };

  const handleMapPress = (e) => setCursorPosition(e.nativeEvent.coordinate);

  const zoomToVehicle = (vehicle) => {
    setSelectedVehicle(vehicle);
    centerMapOnVehicle(vehicle);
  };

  const toggleTracking = (vehicle) => {
    if (trackingEnabled && trackedVehicle?.id === vehicle.id) {
      setTrackingEnabled(false);
      setTrackedVehicle(null);
    } else {
      setTrackingEnabled(true);
      setTrackedVehicle(vehicle);
      centerMapOnVehicle(vehicle);
    }
  };

  const resetView = () => {
    setSelectedVehicle(null);
    setCursorPosition(null);
    setTrackingEnabled(false);
    setTrackedVehicle(null);
    mapRef.current?.animateToRegion({
      latitude: 31.5204,
      longitude: 74.3587,
      latitudeDelta: 15,
      longitudeDelta: 15,
    }, 1000);
  };

  const toggleMapType = () => setMapType(mapType === 'standard' ? 'satellite' : 'standard');

  const getIconColor = (vehicle) => {
    if (vehicle.speed > 3) return 'green';
    if (vehicle.ignition === '1' || vehicle.ignition === true) return 'yellow';
    return 'red';
  };

    return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_GOOGLE}
        initialRegion={{ latitude: 31.5204, longitude: 74.3587, latitudeDelta: 15, longitudeDelta: 15 }}
        mapType={mapType}
        showsUserLocation={false}
        showsCompass
        onPress={handleMapPress}
      >
        <Circle
          center={GEOFENCE_CENTER}
          radius={GEOFENCE_RADIUS}
          strokeColor="rgba(255,0,0,0.8)"
          fillColor="rgba(255,0,0,0.1)"
        />

        {vehicles.map(vehicle => (
          <React.Fragment key={vehicle.id}>
            <Marker
              coordinate={vehicle.coordinate}
              title={vehicle.name}
              description={`Speed: ${vehicle.speed} km/h`}
              onPress={() => zoomToVehicle(vehicle)}
            >
              <MaterialCommunityIcons name="car" size={32} color={getIconColor(vehicle)} />
            </Marker>
            {/* Draw path with color based on geofence */}
            {paths[vehicle.id] && paths[vehicle.id].length > 1 && (() => {
              // Split path into segments by geofence
              const segments = [];
              let currentSegment = [];
              let currentInside = null;
              for (let i = 0; i < paths[vehicle.id].length; i++) {
                const point = paths[vehicle.id][i];
                const inside = getDistanceFromLatLonInMeters(
                  point.latitude,
                  point.longitude,
                  GEOFENCE_CENTER.latitude,
                  GEOFENCE_CENTER.longitude
                ) <= GEOFENCE_RADIUS;
                if (currentInside === null) {
                  currentInside = inside;
                  currentSegment.push(point);
                } else if (inside === currentInside) {
                  currentSegment.push(point);
                } else {
                  // Segment ended, push and start new
                  if (currentSegment.length > 1) segments.push({ inside: currentInside, points: [...currentSegment] });
                  currentSegment = [paths[vehicle.id][i-1], point];
                  currentInside = inside;
                }
              }
              if (currentSegment.length > 1) segments.push({ inside: currentInside, points: currentSegment });
              return segments.map((seg, idx) => (
                <Polyline
                  key={idx}
                  coordinates={seg.points}
                  strokeWidth={4}
                  strokeColor={seg.inside ? 'blue' : 'red'}
                />
              ));
            })()}
          </React.Fragment>
        ))}
      </MapView>

      <View style={styles.controls}>
        <TouchableOpacity style={styles.button} onPress={resetView}><Text style={styles.buttonText}>Reset</Text></TouchableOpacity>
        <TouchableOpacity style={styles.button} onPress={toggleMapType}><Text style={styles.buttonText}>{mapType === 'standard' ? 'Satellite' : 'Map'}</Text></TouchableOpacity>
        <TouchableOpacity style={styles.button} onPress={fetchVehicleData}><Text style={styles.buttonText}>Refresh</Text></TouchableOpacity>
      </View>

      {selectedVehicle && (
        <View style={styles.vehicleInfo}>
          <Text style={styles.vehicleName}>{selectedVehicle.name}</Text>
          <Text style={styles.vehicleDetail}>🚗 Speed: <Text style={{ fontWeight: 'bold' }}>{selectedVehicle.speed} km/h</Text></Text>
          {/* <Text style={styles.vehicleDetail}>🔧 Status: {selectedVehicle.status}</Text>
          <Text style={styles.vehicleDetail}>🔑 Ignition: {selectedVehicle.ignition}</Text> */}
          <Text style={styles.vehicleDetail}>📍 Location: {selectedVehicle.coordinate.latitude.toFixed(5)}, {selectedVehicle.coordinate.longitude.toFixed(5)}</Text>
          <Text style={styles.vehicleDetail}>🕒 Last updated: {selectedVehicle.timestamp}</Text>
          {/* <Text style={styles.vehicleDetail}>📫 Address: {selectedVehicle.address}</Text> */}
          {/* <TouchableOpacity
            style={[styles.trackButton, {
              backgroundColor: trackingEnabled && trackedVehicle?.id === selectedVehicle.id ? '#e74c3c' : '#2ecc71'
            }]}
            onPress={() => toggleTracking(selectedVehicle)}
          >
            <Text style={styles.trackButtonText}>{trackingEnabled && trackedVehicle?.id === selectedVehicle.id ? 'Stop' : 'Track'}</Text>
          </TouchableOpacity> */}
        </View>
      )}

      {loading && <View style={styles.loader}><ActivityIndicator size="large" color="#0000ff" /></View>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { width: Dimensions.get('window').width, height: Dimensions.get('window').height },
  controls: {
    position: 'absolute', top: 40, right: 10, flexDirection: 'column'
  },
  button: {
    backgroundColor: '#fff', padding: 10, marginVertical: 5, borderRadius: 5, elevation: 3,
  },
  buttonText: { fontWeight: 'bold', color: '#000' },
  vehicleInfo: {
    position: 'absolute', bottom: 20, left: 10, right: 10,
    backgroundColor: '#fff', padding: 15, borderRadius: 8, elevation: 5,
  },
  vehicleName: { fontWeight: 'bold', fontSize: 18, marginBottom: 8, textAlign: 'center' },
  vehicleDetail: { fontSize: 14, marginBottom: 4 },
  trackButton: { marginTop: 10, padding: 10, borderRadius: 5, alignItems: 'center' },
  trackButtonText: { color: '#fff', fontWeight: 'bold' },
  loader: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.6)',
  },
});
export default Tracker;