import { Audio } from "expo-av";
import { Platform, PermissionsAndroid, Alert } from "react-native";

/**
 * AudioRecordingManager - Singleton class to manage audio recordings
 * Ensures only one recording object exists at a time to prevent the 
 * "Only one Recording object can be prepared at a given time" error
 */
class AudioRecordingManager {
  constructor() {
    this.currentRecording = null;
    this.isRecording = false;
    this.callbacks = new Set();
  }

  /**
   * Safe cleanup method that checks recording state before stopping
   */
  async safeCleanup(recording = null) {
    const recordingToClean = recording || this.currentRecording;
    
    if (!recordingToClean) return;
    
    try {
      // Check if the recording object has the required methods
      if (typeof recordingToClean.stopAndUnloadAsync === 'function') {
        await recordingToClean.stopAndUnloadAsync();
      }
    } catch (error) {
      // Ignore expected errors during cleanup
      const ignoredErrors = [
        'already been unloaded',
        'Recorder does not exist',
        'Recording is not prepared',
        'Recording has not been prepared',
        'Cannot unload a Recording that has already been unloaded'
      ];
      if (!ignoredErrors.some(msg => error.message?.includes(msg))) {
        console.error("Error during safe cleanup:", error);
      }
    }
    
    // Always clean up state regardless of errors
    if (!recording) {
      this.currentRecording = null;
      this.isRecording = false;
      this.notifyCallbacks(false, null);
    }
  }

  /**
   * Add a callback to be notified of recording state changes
   */
  addCallback(callback) {
    this.callbacks.add(callback);
  }

  /**
   * Remove a callback
   */
  removeCallback(callback) {
    this.callbacks.delete(callback);
  }

  /**
   * Notify all callbacks of state changes
   */
  notifyCallbacks(isRecording, recording) {
    this.callbacks.forEach(callback => {
      try {
        callback(isRecording, recording);
      } catch (error) {
        console.error('Error in recording callback:', error);
      }
    });
  }

  /**
   * Start recording with the given configuration
   */
  async startRecording(recordingConfig = {}) {
    try {
      // If there's already a recording, stop it first
      if (this.currentRecording) {
        await this.stopRecording();
      }

      // Set audio mode for recording
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });

      // Request microphone permission on Android
      if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
          {
            title: 'Microphone Permission',
            message: 'This app needs access to your microphone to record audio.',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          }
        );
        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          throw new Error('Microphone permission denied');
        }
      }

      // Default recording configuration
      const defaultConfig = {
        android: {
          extension: ".wav",
          outputFormat: Audio.RECORDING_OUTPUT_FORMAT_DEFAULT,
          audioEncoder: Audio.RECORDING_OPTION_ANDROID_AUDIO_ENCODER_DEFAULT,
          sampleRate: 16000,
          numberOfChannels: 1,
          bitRate: 128000,
        },
        ios: {
          extension: ".wav",
          outputFormat: Audio.RECORDING_OUTPUT_FORMAT_LINEARPCM,
          audioQuality: Audio.RECORDING_OPTION_IOS_AUDIO_QUALITY_MEDIUM,
          sampleRate: 16000,
          numberOfChannels: 1,
          bitRate: 128000,
          linearPCMBitDepth: 16,
          linearPCMIsBigEndian: false,
          linearPCMIsFloat: false,
        },
      };

      const config = { ...defaultConfig, ...recordingConfig };
      const { recording } = await Audio.Recording.createAsync(config);
      
      this.currentRecording = recording;
      this.isRecording = true;
      
      // Notify all subscribers
      this.notifyCallbacks(true, recording);
      
      return recording;
    } catch (error) {
      console.error("Failed to start recording:", error);
      this.currentRecording = null;
      this.isRecording = false;
      this.notifyCallbacks(false, null);
      throw error;
    }
  }

  /**
   * Stop the current recording
   */
  async stopRecording() {
    if (!this.currentRecording || !this.isRecording) {
      return null;
    }

    try {
      await this.currentRecording.stopAndUnloadAsync();
      const uri = this.currentRecording.getURI();
      
      // Clean up
      const recordingToReturn = this.currentRecording;
      this.currentRecording = null;
      this.isRecording = false;
      
      // Notify all subscribers
      this.notifyCallbacks(false, null);
      
      return { recording: recordingToReturn, uri };
    } catch (error) {
      // Ignore expected errors but log others
      const ignoredErrors = [
        'already been unloaded',
        'Recorder does not exist',
        'Recording is not prepared',
        'Recording has not been prepared',
        'Cannot unload a Recording that has already been unloaded'
      ];
      const shouldIgnore = ignoredErrors.some(msg => error.message?.includes(msg));
      
      if (!shouldIgnore) {
        console.error("Failed to stop recording:", error);
      }
      
      // Still clean up on error
      this.currentRecording = null;
      this.isRecording = false;
      this.notifyCallbacks(false, null);
      
      // Don't throw the error if it's expected
      if (shouldIgnore) {
        return null;
      }
      throw error;
    }
  }

  /**
   * Force cleanup of any current recording
   */
  async cleanup() {
    await this.safeCleanup();
  }

  /**
   * Check if currently recording
   */
  getIsRecording() {
    return this.isRecording;
  }

  /**
   * Get current recording object
   */
  getCurrentRecording() {
    return this.currentRecording;
  }

  /**
   * Request microphone permissions
   */
  async requestPermissions() {
    try {
      const { status } = await Audio.requestPermissionsAsync();
      return status === "granted";
    } catch (error) {
      console.error("Failed to request audio permissions:", error);
      return false;
    }
  }
}

// Export singleton instance
export default new AudioRecordingManager();