import type { LanguageCode } from '../types/index.js';

export interface Translations {
  brandName: string;
  brandTagline: string;
  nav: {
    dashboard: string;
    cropDoctor: string;
    irrigation: string;
    weather: string;
    assistant: string;
    crops: string;
    history: string;
    analytics: string;
    notifications: string;
    settings: string;
    help: string;
    logout: string;
  };
  common: {
    demoModeBanner: string;
    scenarioA: string;
    scenarioB: string;
    save: string;
    cancel: string;
    delete: string;
    edit: string;
    refresh: string;
    loading: string;
    submit: string;
    clear: string;
    generatePlan: string;
    noDataYet: string;
    markAllRead: string;
    liveWeather: string;
    simulatedData: string;
    manualInput: string;
    confidence: string;
    recommended: string;
    notRecommended: string;
    postponed: string;
    errorGeneric: string;
    optional: string;
  };
  auth: {
    welcomeTitle: string;
    welcomeSubtitle: string;
    signIn: string;
    register: string;
    forgotPassword: string;
    fullName: string;
    email: string;
    password: string;
    farmLocation: string;
    preferredCrop: string;
    createAccount: string;
    backToLogin: string;
    exploreDemo: string;
    demoNote: string;
    passwordHint: string;
    resetInstructions: string;
  };
  dashboard: {
    greeting: string;
    weatherOverview: string;
    farmOverview: string;
    quickActions: string;
    alertsHeading: string;
    actionPlanHeading: string;
    analyticsSnapshot: string;
    analyzeCrop: string;
    checkIrrigation: string;
    viewWeather: string;
    askAssistant: string;
    soilMoisture: string;
    growthStage: string;
    latestHealth: string;
    irrigationStatus: string;
    rain24h: string;
    humidity: string;
    windSpeed: string;
    inputsUsed: string;
    missingInputs: string;
  };
  cropDoctor: {
    title: string;
    subtitle: string;
    uploadTitle: string;
    uploadHint: string;
    cropTypeLabel: string;
    analyzeButton: string;
    loadSampleBlight: string;
    loadSampleHealthy: string;
    resultsHeading: string;
    symptomsHeading: string;
    actionsHeading: string;
    preventionHeading: string;
    recentHeading: string;
  };
  irrigation: {
    title: string;
    subtitle: string;
    soilMoistureLabel: string;
    soilTypeLabel: string;
    hoursSinceLabel: string;
    liveWeatherToggle: string;
    calculateButton: string;
    customRulesHeading: string;
    resultHeading: string;
    soilStatusLabel: string;
    rainfallLabel: string;
    nextCheckLabel: string;
    estWaterLabel: string;
    historyHeading: string;
  };
  weather: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    useMyLocation: string;
    forecast7Day: string;
    hourlyRain: string;
    alertsTitle: string;
    cropGuidanceTitle: string;
    updatedAt: string;
  };
  assistant: {
    title: string;
    subtitle: string;
    placeholder: string;
    send: string;
    suggestedHeading: string;
    contextHeading: string;
    fallbackBanner: string;
    liveBanner: string;
  };
}

export const TRANSLATIONS: Record<LanguageCode, Translations> = {
  en: {
    brandName: 'AGRIWISE AI',
    brandTagline: 'Empowering Farmers with Intelligence. Growing a Smarter Tomorrow.',
    nav: {
      dashboard: 'Dashboard',
      cropDoctor: 'Crop Detector',
      irrigation: 'Smart Irrigation',
      weather: 'Weather',
      assistant: 'AI Assistant',
      crops: 'My Crops',
      history: 'History',
      analytics: 'Analytics',
      notifications: 'Alerts',
      settings: 'Settings',
      help: 'Help & About',
      logout: 'Sign Out',
    },
    common: {
      demoModeBanner: 'Demo Mode — Showing simulated farm data for NAYASA HackFest ’26 evaluation.',
      scenarioA: 'Scenario A: Dry Forecast',
      scenarioB: 'Scenario B: Rain Expected',
      save: 'Save Changes',
      cancel: 'Cancel',
      delete: 'Delete',
      edit: 'Edit',
      refresh: 'Refresh',
      loading: 'Loading…',
      submit: 'Submit',
      clear: 'Clear',
      generatePlan: 'Refresh Action Plan',
      noDataYet: 'No records yet',
      markAllRead: 'Mark all read',
      liveWeather: 'Open-Meteo live forecast',
      simulatedData: 'Simulated demo data',
      manualInput: 'Manual field input',
      confidence: 'Confidence',
      recommended: 'Irrigate',
      notRecommended: 'Skip Irrigation',
      postponed: 'Postpone (Rain)',
      errorGeneric: 'Something went wrong. Please try again.',
      optional: 'optional',
    },
    auth: {
      welcomeTitle: 'Smarter daily decisions for every field.',
      welcomeSubtitle:
        'Combine crop leaf screening, soil moisture readings, and live weather forecasts into one unified daily action plan.',
      signIn: 'Sign In',
      register: 'Create Account',
      forgotPassword: 'Forgot Password',
      fullName: 'Full Name',
      email: 'Email Address',
      password: 'Password',
      farmLocation: 'Farm Location',
      preferredCrop: 'Primary Crop',
      createAccount: 'Register Farm Account',
      backToLogin: 'Back to Sign In',
      exploreDemo: 'Explore Hackathon Demo Mode',
      demoNote: 'Explore Scenario A (dry forecast) vs Scenario B (rain expected) immediately — no account needed.',
      passwordHint: 'Minimum 8 characters with at least one letter and one number.',
      resetInstructions: 'Enter your registered email to initiate a password reset.',
    },
    dashboard: {
      greeting: 'Welcome back',
      weatherOverview: 'Weather Overview',
      farmOverview: 'Active Plot Overview',
      quickActions: 'Quick Actions',
      alertsHeading: 'Active Farming Alerts',
      actionPlanHeading: 'Today’s Unified Farming Action Plan',
      analyticsSnapshot: 'Soil Moisture Trend',
      analyzeCrop: 'Analyze Crop',
      checkIrrigation: 'Check Irrigation',
      viewWeather: 'View Weather',
      askAssistant: 'Ask Assistant',
      soilMoisture: 'Soil Moisture',
      growthStage: 'Growth Stage',
      latestHealth: 'Latest Health Check',
      irrigationStatus: 'Irrigation Decision',
      rain24h: '24h Rain Forecast',
      humidity: 'Humidity',
      windSpeed: 'Wind Speed',
      inputsUsed: 'Inputs Combined',
      missingInputs: 'Missing Inputs',
    },
    cropDoctor: {
      title: 'AI Crop Detector',
      subtitle: 'Upload a clear crop leaf photograph for PlantVillage-aligned visual disease screening.',
      uploadTitle: 'Upload leaf image',
      uploadHint: 'JPEG, PNG, or WebP · Max 5 MB · Bright daylight close-up works best',
      cropTypeLabel: 'Crop Type',
      analyzeButton: 'Screen Leaf Image',
      loadSampleBlight: 'Load Sample (Early Blight)',
      loadSampleHealthy: 'Load Sample (Healthy Leaf)',
      resultsHeading: 'Screening Result',
      symptomsHeading: 'Observed / Reference Symptoms',
      actionsHeading: 'Recommended Next Steps',
      preventionHeading: 'Prevention Notes',
      recentHeading: 'Previous Screenings',
    },
    irrigation: {
      title: 'Smart Irrigation Predictor',
      subtitle: 'Weigh soil moisture, crop stage, soil type, and upcoming rain before watering.',
      soilMoistureLabel: 'Current Soil Moisture (%)',
      soilTypeLabel: 'Soil Type',
      hoursSinceLabel: 'Hours Since Last Irrigation',
      liveWeatherToggle: 'Fetch live Open-Meteo rainfall & temperature forecast',
      calculateButton: 'Evaluate Irrigation Decision',
      customRulesHeading: 'Adjustable Crop Thresholds',
      resultHeading: 'Irrigation Assessment',
      soilStatusLabel: 'Soil Status',
      rainfallLabel: 'Rainfall Consideration',
      nextCheckLabel: 'Recheck In',
      estWaterLabel: 'Estimated Depth (Simplified)',
      historyHeading: 'Assessment History',
    },
    weather: {
      title: 'Crop & Weather Intelligence',
      subtitle: 'Live forecasts from Open-Meteo with crop-specific guidance and rain alerts.',
      searchPlaceholder: 'Search village, town, or district…',
      useMyLocation: 'Use My Location',
      forecast7Day: '7-Day Forecast',
      hourlyRain: 'Next 24 Hours Rain Probability',
      alertsTitle: 'Weather Advisories',
      cropGuidanceTitle: 'Crop Management Notes',
      updatedAt: 'Forecast updated',
    },
    assistant: {
      title: 'AI Farming Assistant',
      subtitle: 'Context-aware guidance using your active crop, moisture reading, weather, and leaf screenings.',
      placeholder: 'Ask about watering, yellowing leaves, or your action plan…',
      send: 'Send',
      suggestedHeading: 'Suggested Questions',
      contextHeading: 'Farm Context Shared',
      fallbackBanner: 'Fallback Mode — Answering with the transparent rule-based engine because no live AI API key is configured.',
      liveBanner: 'Live AI Mode — Powered server-side by Gemini with your active farm context.',
    },
  },
  te: {
    brandName: 'AGRIWISE AI',
    brandTagline: 'రైతులకు తెలివైన మార్గదర్శనం. మెరుగైన భవిష్యత్తుకు సాగు.',
    nav: {
      dashboard: 'డ్యాష్‌బోర్డ్',
      cropDoctor: 'పంట గుర్తింపు',
      irrigation: 'నీటిపారుదల',
      weather: 'వాతావరణం',
      assistant: 'AI సహాయకుడు',
      crops: 'నా పంటలు',
      history: 'చరిత్ర',
      analytics: 'విశ్లేషణలు',
      notifications: 'హెచ్చరికలు',
      settings: 'సెట్టింగులు',
      help: 'సహాయం & సమాచారం',
      logout: 'లాగౌట్',
    },
    common: {
      demoModeBanner: 'డెమో మోడ్ — నయాసా హ్యాక్‌ఫెస్ట్ ’26 ప్రదర్శన కోసం నమూనా పొలం డేటా చూపబడుతోంది.',
      scenarioA: 'సందర్భం A: పొడి వాతావరణం',
      scenarioB: 'సందర్భం B: వర్ష సూచన',
      save: 'మార్పులు సేవ్ చేయి',
      cancel: 'రద్దు చేయి',
      delete: 'తొలగించు',
      edit: 'సవరించు',
      refresh: 'రిఫ్రెష్',
      loading: 'లోడ్ అవుతోంది…',
      submit: 'సమర్పించు',
      clear: 'తొలగించు',
      generatePlan: 'చర్య ప్రణాళికను నవీకరించు',
      noDataYet: 'ఇంకా నమోదులు లేవు',
      markAllRead: 'అన్నీ చదివినట్లు గుర్తించు',
      liveWeather: 'Open-Meteo ప్రత్యక్ష అంచనా',
      simulatedData: 'నమూనా డెమో డేటా',
      manualInput: 'చేతితో నమోదు',
      confidence: 'నమ్మకం',
      recommended: 'నీరు పెట్టాలి',
      notRecommended: 'నీరు అవసరం లేదు',
      postponed: 'వాయిదా వేయండి (వర్షం)',
      errorGeneric: 'ఏదో లోపం జరిగింది. దయచేసి మళ్లీ ప్రయత్నించండి.',
      optional: 'ఐచ్ఛికం',
    },
    auth: {
      welcomeTitle: 'ప్రతి పొలానికి తెలివైన రోజువారీ నిర్ణయాలు.',
      welcomeSubtitle: 'ఆకు వ్యాధి పరీక్ష, నేల తేమ మరియు వాతావరణ సూచనలను ఒకే ప్రణాళికలో పొందండి.',
      signIn: 'లాగిన్',
      register: 'ఖాతా తెరవండి',
      forgotPassword: 'పాస్‌వర్డ్ మర్చిపోయారా',
      fullName: 'పూర్తి పేరు',
      email: 'ఈమెయిల్ చిరునామా',
      password: 'పాస్‌వర్డ్',
      farmLocation: 'పొలం ప్రదేశం',
      preferredCrop: 'ప్రధాన పంట',
      createAccount: 'ఖాతా నమోదు చేయండి',
      backToLogin: 'లాగిన్‌కు తిరిగి వెళ్ళండి',
      exploreDemo: 'హ్యాకథాన్ డెమో మోడ్ చూడండి',
      demoNote: 'ఖాతా లేకుండానే సందర్భం A మరియు సందర్భం B లను పరిశీలించండి.',
      passwordHint: 'కనీసం 8 అక్షరాలు (ఒక అక్షరం మరియు ఒక సంఖ్య ఉండాలి).',
      resetInstructions: 'పాస్‌వర్డ్ రీసెట్ కోసం మీ ఈమెయిల్ నమోదు చేయండి.',
    },
    dashboard: {
      greeting: 'స్వాగతం',
      weatherOverview: 'వాతావరణ అవలోకనం',
      farmOverview: 'పంట స్థితి',
      quickActions: 'త్వరిత చర్యలు',
      alertsHeading: 'ముఖ్య హెచ్చరికలు',
      actionPlanHeading: 'ఈరోజు సమగ్ర వ్యవసాయ చర్య ప్రణాళిక',
      analyticsSnapshot: 'నేల తేమ ధోరణి',
      analyzeCrop: 'ఆకును పరీక్షించు',
      checkIrrigation: 'నీటిపారుదల తనిఖీ',
      viewWeather: 'వాతావరణం చూడు',
      askAssistant: 'సహాయకుడిని అడుగు',
      soilMoisture: 'నేల తేమ',
      growthStage: 'పెరుగుదల దశ',
      latestHealth: 'తాజా పరీక్ష',
      irrigationStatus: 'నీటిపారుదల నిర్ణయం',
      rain24h: '24 గంటల వర్ష సూచన',
      humidity: 'తేమ శాతం',
      windSpeed: 'గాలి వేగం',
      inputsUsed: 'వాడిన వివరాలు',
      missingInputs: 'లేని వివరాలు',
    },
    cropDoctor: {
      title: 'AI పంట గుర్తింపు',
      subtitle: 'వ్యాధి లక్షణాలను గుర్తించేందుకు స్పష్టమైన ఆకు ఫోటోను అప్‌లోడ్ చేయండి.',
      uploadTitle: 'ఆకు చిత్రాన్ని అప్‌లోడ్ చేయండి',
      uploadHint: 'JPEG, PNG లేదా WebP · గరిష్టంగా 5 MB',
      cropTypeLabel: 'పంట రకం',
      analyzeButton: 'ఆకును విశ్లేషించు',
      loadSampleBlight: 'నమూనా (ఎర్లీ బ్లైట్)',
      loadSampleHealthy: 'నమూనా (ఆరోగ్యకర ఆకు)',
      resultsHeading: 'పరీక్ష ఫలితం',
      symptomsHeading: 'లక్షణాలు',
      actionsHeading: 'తదుపరి సూచనలు',
      preventionHeading: 'నివారణ జాగ్రత్తలు',
      recentHeading: 'మునుపటి పరీక్షలు',
    },
    irrigation: {
      title: 'స్మార్ట్ నీటిపారుదల అంచనా',
      subtitle: 'నీరు పెట్టే ముందు నేల తేమ, పంట దశ మరియు వర్ష సూచనలను పరిశీలించండి.',
      soilMoistureLabel: 'ప్రస్తుత నేల తేమ (%)',
      soilTypeLabel: 'నేల రకం',
      hoursSinceLabel: 'చివరిసారి నీరు పెట్టిన గంటలు',
      liveWeatherToggle: 'ప్రత్యక్ష Open-Meteo వర్ష సూచనను తీసుకురా',
      calculateButton: 'నీటిపారుదల నిర్ణయం తీసుకోండి',
      customRulesHeading: 'పంట పరిమితుల సవరణ',
      resultHeading: 'నీటిపారుదల అంచనా',
      soilStatusLabel: 'నేల స్థితి',
      rainfallLabel: 'వర్ష సూచన పరిగణన',
      nextCheckLabel: 'తదుపరి తనిఖీ',
      estWaterLabel: 'అంచనా నీటి లోతు (సరళమైనది)',
      historyHeading: 'తనిఖీ చరిత్ర',
    },
    weather: {
      title: 'పంట & వాతావరణ సమాచారం',
      subtitle: 'Open-Meteo నుండి ప్రత్యక్ష వాతావరణ అంచనాలు మరియు పంట సూచనలు.',
      searchPlaceholder: 'గ్రామం లేదా పట్టణం వెతకండి…',
      useMyLocation: 'నా లొకేషన్ వాడు',
      forecast7Day: '7 రోజుల అంచనా',
      hourlyRain: 'వచ్చే 24 గంటల వర్ష అవకాశం',
      alertsTitle: 'వాతావరణ హెచ్చరికలు',
      cropGuidanceTitle: 'పంట నిర్వహణ సూచనలు',
      updatedAt: 'తాజా అప్‌డేట్',
    },
    assistant: {
      title: 'AI వ్యవసాయ సహాయకుడు',
      subtitle: 'మీ పంట, నేల తేమ మరియు వాతావరణం ఆధారంగా సులభమైన సలహాలు.',
      placeholder: 'నీటిపారుదల, ఆకుల రంగు మారడం లేదా ప్రణాళిక గురించి అడగండి…',
      send: 'పంపు',
      suggestedHeading: 'సూచించిన ప్రశ్నలు',
      contextHeading: 'పంచుకున్న పొలం సమాచారం',
      fallbackBanner: 'ఫాల్‌బ్యాక్ మోడ్ — AI కీ సెట్ చేయబడనందున నియమ-ఆధారిత సహాయకుడు సమాధానం ఇస్తున్నాడు.',
      liveBanner: 'లైవ్ AI మోడ్ — మీ పొలం సమాచారంతో సర్వర్-సైడ్ Gemini ద్వారా.',
    },
  },
  hi: {
    brandName: 'AGRIWISE AI',
    brandTagline: 'किसानों को ज्ञान की शक्ति। एक स्मार्ट कल की खेती।',
    nav: {
      dashboard: 'डैशबोर्ड',
      cropDoctor: 'फसल पहचानकर्ता',
      irrigation: 'स्मार्ट सिंचाई',
      weather: 'मौसम',
      assistant: 'AI सहायक',
      crops: 'मेरी फसलें',
      history: 'इतिहास',
      analytics: 'विश्लेषण',
      notifications: 'अलर्ट',
      settings: 'सेटिंग्स',
      help: 'सहायता व परिचय',
      logout: 'लॉग आउट',
    },
    common: {
      demoModeBanner: 'डेमो मोड — NAYASA HackFest ’26 प्रदर्शन के लिए नमूना खेत डेटा दिखाया जा रहा है।',
      scenarioA: 'परिदृश्य A: शुष्क पूर्वानुमान',
      scenarioB: 'परिदृश्य B: बारिश की संभावना',
      save: 'बदलाव सहेजें',
      cancel: 'रद्द करें',
      delete: 'हटाएँ',
      edit: 'संपादित करें',
      refresh: 'रिफ्रेश',
      loading: 'लोड हो रहा है…',
      submit: 'जमा करें',
      clear: 'साफ़ करें',
      generatePlan: 'कार्य योजना अपडेट करें',
      noDataYet: 'अभी कोई रिकॉर्ड नहीं',
      markAllRead: 'सभी पढ़ा हुआ चिह्नित करें',
      liveWeather: 'Open-Meteo लाइव पूर्वानुमान',
      simulatedData: 'नमूना डेमो डेटा',
      manualInput: 'मैनुअल इनपुट',
      confidence: 'विश्वास स्तर',
      recommended: 'सिंचाई करें',
      notRecommended: 'सिंचाई रोकें',
      postponed: 'स्थगित करें (बारिश)',
      errorGeneric: 'कुछ गलत हुआ। कृपया पुनः प्रयास करें।',
      optional: 'वैकल्पिक',
    },
    auth: {
      welcomeTitle: 'हर खेत के लिए स्मार्ट दैनिक निर्णय।',
      welcomeSubtitle: 'पत्ती रोग जांच, मिट्टी की नमी और मौसम पूर्वानुमान को एक दैनिक कार्य योजना में जोड़ें।',
      signIn: 'साइन इन',
      register: 'खाता बनाएँ',
      forgotPassword: 'पासवर्ड भूल गए',
      fullName: 'पूरा नाम',
      email: 'ईमेल पता',
      password: 'पासवर्ड',
      farmLocation: 'खेत का स्थान',
      preferredCrop: 'मुख्य फसल',
      createAccount: 'किसान खाता बनाएँ',
      backToLogin: 'साइन इन पर वापस',
      exploreDemo: 'हैकथॉन डेमो मोड देखें',
      demoNote: 'बिना खाते के परिदृश्य A और परिदृश्य B का परीक्षण करें।',
      passwordHint: 'कम से कम 8 अक्षर (एक अक्षर और एक अंक शामिल हो)।',
      resetInstructions: 'पासवर्ड रीसेट के लिए अपना ईमेल दर्ज करें।',
    },
    dashboard: {
      greeting: 'वापस स्वागत है',
      weatherOverview: 'मौसम सारांश',
      farmOverview: 'सक्रिय फसल स्थिति',
      quickActions: 'त्वरित कार्य',
      alertsHeading: 'सक्रिय कृषि अलर्ट',
      actionPlanHeading: 'आज की एकीकृत कृषि कार्य योजना',
      analyticsSnapshot: 'मिट्टी की नमी रुझान',
      analyzeCrop: 'पत्ती जांचें',
      checkIrrigation: 'सिंचाई जांचें',
      viewWeather: 'मौसम देखें',
      askAssistant: 'सहायक से पूछें',
      soilMoisture: 'मिट्टी की नमी',
      growthStage: 'विकास अवस्था',
      latestHealth: 'ताज़ा स्वास्थ्य जांच',
      irrigationStatus: 'सिंचाई निर्णय',
      rain24h: '24 घंटे बारिश पूर्वानुमान',
      humidity: 'आर्द्रता',
      windSpeed: 'हवा की गति',
      inputsUsed: 'उपयोग किए गए इनपुट',
      missingInputs: 'अनुपलब्ध इनपुट',
    },
    cropDoctor: {
      title: 'AI फसल पहचानकर्ता',
      subtitle: 'रोग लक्षण जांचने के लिए स्पष्ट पत्ती फोटो अपलोड करें।',
      uploadTitle: 'पत्ती की छवि अपलोड करें',
      uploadHint: 'JPEG, PNG या WebP · अधिकतम 5 MB',
      cropTypeLabel: 'फसल का प्रकार',
      analyzeButton: 'पत्ती की जांच करें',
      loadSampleBlight: 'नमूना (अर्ली ब्लाइट)',
      loadSampleHealthy: 'नमूना (स्वस्थ पत्ती)',
      resultsHeading: 'जांच परिणाम',
      symptomsHeading: 'संभावित लक्षण',
      actionsHeading: 'सुझाए गए कदम',
      preventionHeading: 'बचाव सुझाव',
      recentHeading: 'पिछली जांचें',
    },
    irrigation: {
      title: 'स्मार्ट सिंचाई पूर्वानुमान',
      subtitle: 'सिंचाई से पहले मिट्टी की नमी, फसल अवस्था और आगामी बारिश पर विचार करें।',
      soilMoistureLabel: 'वर्तमान मिट्टी की नमी (%)',
      soilTypeLabel: 'मिट्टी का प्रकार',
      hoursSinceLabel: 'पिछली सिंचाई के घंटे',
      liveWeatherToggle: 'लाइव Open-Meteo बारिश पूर्वानुमान लाएँ',
      calculateButton: 'सिंचाई निर्णय निकालें',
      customRulesHeading: 'अनुकूलन योग्य फसल सीमाएँ',
      resultHeading: 'सिंचाई मूल्यांकन',
      soilStatusLabel: 'मिट्टी की स्थिति',
      rainfallLabel: 'बारिश विचार',
      nextCheckLabel: 'अगली जांच',
      estWaterLabel: 'अनुमानित पानी गहराई (सरल)',
      historyHeading: 'मूल्यांकन इतिहास',
    },
    weather: {
      title: 'फसल व मौसम जानकारी',
      subtitle: 'Open-Meteo से लाइव पूर्वानुमान और फसल प्रबंधन सलाह।',
      searchPlaceholder: 'गाँव, कस्बा या जिला खोजें…',
      useMyLocation: 'मेरा स्थान उपयोग करें',
      forecast7Day: '7-दिन का पूर्वानुमान',
      hourlyRain: 'अगले 24 घंटे बारिश संभावना',
      alertsTitle: 'मौसम चेतावनियाँ',
      cropGuidanceTitle: 'फसल प्रबंधन नोट्स',
      updatedAt: 'पूर्वानुमान अपडेट',
    },
    assistant: {
      title: 'AI कृषि सहायक',
      subtitle: 'आपकी फसल, नमी, मौसम और पत्ती जांच के आधार पर सरल मार्गदर्शन।',
      placeholder: 'सिंचाई, पीली पत्तियों या कार्य योजना के बारे में पूछें…',
      send: 'भेजें',
      suggestedHeading: 'सुझाए गए प्रश्न',
      contextHeading: 'साझा खेत संदर्भ',
      fallbackBanner: 'फ़ॉलबैक मोड — लाइव AI कुंजी कॉन्फ़िगर न होने से नियम-आधारित उत्तर दिए जा रहे हैं।',
      liveBanner: 'लाइव AI मोड — आपके सक्रिय खेत संदर्भ के साथ सर्वर-साइड Gemini द्वारा संचालित।',
    },
  },
};
