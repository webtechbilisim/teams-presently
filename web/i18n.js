/* Presently — UI strings.
 * Language is picked from the Teams client locale (or the browser locale outside Teams).
 * To add a language, copy the "en" block, translate it and register it under its ISO code.
 */
window.PRESENTLY_I18N = {
  en: {
    title: "Presently",
    demo: "Demo",
    search: "Search people, titles or departments…",
    viewChart: "Chart",
    viewDept: "Departments",
    zoomOut: "Zoom out", zoomIn: "Zoom in", zoomFit: "Fit to screen",
    refresh: "Refresh now",
    close: "Close",
    loading: "Loading your team…",
    all: "All",
    online: "{n} online",
    onlineOf: "{on}/{total} online",
    onlineTip: "People online in this team",
    you: "you",
    showTeam: "Show team", hideTeam: "Hide team",
    noMatch: "No matching people.",
    noDept: "No department",
    noReports: "Nobody reports to you in Microsoft Entra ID yet, so there is no team to show.",
    footer: "{n} people · Updated {time} · Presence refreshes every {s}s",
    department: "Department", manager: "Manager", team: "Team", directReports: "{n} direct reports",
    email: "Email", phone: "Phone", mobile: "Mobile", office: "Office",
    chat: "Chat", call: "Call",
    signIn: "Sign in",
    errForbidden: "Access denied (403). An admin needs to grant consent for User.Read.All and Presence.Read.All.",
    errConsent: "Sign-in is required to continue.",
    errGeneric: "Something went wrong: {msg}",
    errThrottled: "Microsoft Graph throttled the request too many times (429).",
    stale: "Not updated since {time}.",
    status: {
      available: "Available", busy: "Busy", dnd: "Do not disturb", away: "Away", ooo: "Out of office", offline: "Offline"
    },
    activity: {
      Available: "Available", AvailableIdle: "Available (idle)", Away: "Away", BeRightBack: "Be right back",
      Busy: "Busy", BusyIdle: "Busy (idle)", DoNotDisturb: "Do not disturb", InACall: "In a call",
      InAConferenceCall: "In a conference call", InAMeeting: "In a meeting", Inactive: "Inactive",
      Offline: "Offline", OffWork: "Off work", OutOfOffice: "Out of office", PresenceUnknown: "Unknown",
      Presenting: "Presenting", UrgentInterruptionsOnly: "Urgent interruptions only", Focusing: "Focusing"
    }
  },
  tr: {
    title: "Presently",
    demo: "Demo",
    search: "Kişi, unvan veya departman ara…",
    viewChart: "Şema",
    viewDept: "Departman",
    zoomOut: "Uzaklaştır", zoomIn: "Yakınlaştır", zoomFit: "Ekrana sığdır",
    refresh: "Şimdi yenile",
    close: "Kapat",
    loading: "Ekibiniz yükleniyor…",
    all: "Tümü",
    online: "{n} çevrimiçi",
    onlineOf: "{on}/{total} çevrimiçi",
    onlineTip: "Ekipte çevrimiçi kişi sayısı",
    you: "siz",
    showTeam: "Ekibi göster", hideTeam: "Ekibi gizle",
    noMatch: "Eşleşen kişi yok.",
    noDept: "Departman belirtilmemiş",
    noReports: "Microsoft Entra ID'de size bağlı kimse görünmüyor, bu yüzden gösterilecek bir ekip yok.",
    footer: "{n} kişi · Son güncelleme: {time} · Durumlar {s} sn'de bir yenilenir",
    department: "Departman", manager: "Yöneticisi", team: "Ekip", directReports: "{n} doğrudan bağlı",
    email: "E-posta", phone: "Telefon", mobile: "Cep", office: "Ofis",
    chat: "Sohbet", call: "Ara",
    signIn: "Oturum aç",
    errForbidden: "Erişim reddedildi (403). Bir yöneticinin User.Read.All ve Presence.Read.All izinlerine onay vermesi gerekiyor.",
    errConsent: "Devam etmek için oturum açmanız gerekiyor.",
    errGeneric: "Bir hata oluştu: {msg}",
    errThrottled: "Microsoft Graph isteği çok kez kısıtladı (429).",
    stale: "{time} saatinden beri güncellenmedi.",
    status: {
      available: "Uygun", busy: "Meşgul", dnd: "Rahatsız etmeyin", away: "Uzakta", ooo: "Ofis dışında", offline: "Çevrimdışı"
    },
    activity: {
      Available: "Uygun", AvailableIdle: "Uygun (boşta)", Away: "Uzakta", BeRightBack: "Hemen döneceğim",
      Busy: "Meşgul", BusyIdle: "Meşgul (boşta)", DoNotDisturb: "Rahatsız etmeyin", InACall: "Görüşmede",
      InAConferenceCall: "Konferans görüşmesinde", InAMeeting: "Toplantıda", Inactive: "Etkin değil",
      Offline: "Çevrimdışı", OffWork: "Mesai dışı", OutOfOffice: "Ofis dışında", PresenceUnknown: "Bilinmiyor",
      Presenting: "Sunum yapıyor", UrgentInterruptionsOnly: "Yalnızca acil", Focusing: "Odaklanıyor"
    }
  }
};
