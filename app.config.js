const fs = require('fs');
const path = require('path');

module.exports = ({ config }) => {
  const localNotificationPreview = process.env.SAVEWISE_NOTIFICATION_PREVIEW === '1';
  const localFile = path.join(__dirname, 'google-services.json');
  const googleServicesFile = process.env.GOOGLE_SERVICES_JSON || (fs.existsSync(localFile) ? localFile : undefined);
  const requiresAndroidPush = process.env.REQUIRE_ANDROID_PUSH === '1' ||
    (process.env.EAS_BUILD_PLATFORM === 'android' && !localNotificationPreview);
  if (requiresAndroidPush) {
    if (localNotificationPreview) throw new Error('The SaveWise notification preview uses local alerts only.');
    const resolved = googleServicesFile && path.resolve(__dirname, googleServicesFile);
    if (!resolved || !fs.existsSync(resolved)) {
      throw new Error('Android push requires the GOOGLE_SERVICES_JSON file variable or frontend/google-services.json.');
    }
    const firebase = JSON.parse(fs.readFileSync(resolved, 'utf8'));
    if (!firebase.client?.some((entry) => entry.client_info?.android_client_info?.package_name === config.android.package)) {
      throw new Error(`The Firebase configuration does not include the Android package ${config.android.package}.`);
    }
  }

  return {
    ...config,
    extra: { ...config.extra, localNotificationPreview },
    android: {
      ...config.android,
      ...(localNotificationPreview
        ? { package: `${config.android.package}.notificationpreview` }
        : googleServicesFile ? { googleServicesFile } : {})
    }
  };
};
