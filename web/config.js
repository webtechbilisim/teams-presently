// Presently configuration
//
// Everything about the user comes from their Teams sign-in: who they are,
// which tenant they belong to, which language they use, and therefore whose
// team is shown (always the signed-in user at the root of the chart).
//
// The only required value is the Microsoft Entra app (client) ID.
// Leave it empty to run in demo mode with sample data.
window.APP_CONFIG = {
  clientId: "",

  // Optional tuning. The defaults work for most organizations.
  presenceRefreshSeconds: 30, // how often presence is polled
  orgRefreshMinutes: 30,      // how often the reporting tree is reloaded
  maxDepth: 6,                // levels loaded below the signed-in user
  loadPhotos: true            // lazy-load profile photos
};
