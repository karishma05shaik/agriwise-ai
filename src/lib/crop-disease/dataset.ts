export interface DiseaseInfoEntry {
  plantVillageClass: string;
  crop: string;
  diseaseName: string;
  isHealthy: boolean;
  symptoms: string[];
  recommendedActions: string[];
  preventionTips: string[];
}

/**
 * Curated PlantVillage-aligned reference information for verified symptom
 * descriptions and safe, non-prescriptive next steps. Never invents pesticide
 * dosages or guaranteed cures.
 */
export const DISEASE_DATASET: DiseaseInfoEntry[] = [
  {
    plantVillageClass: 'Tomato___Early_blight',
    crop: 'Tomato',
    diseaseName: 'Early Blight',
    isHealthy: false,
    symptoms: [
      'Dark brown spots with concentric target-like rings on older lower leaves',
      'Yellowing halo surrounding individual lesions',
      'Gradual upward progression from bottom foliage toward stems',
    ],
    recommendedActions: [
      'Remove heavily affected lower leaves and dispose of them away from the field',
      'Avoid overhead watering; water at the soil base during morning hours',
      'Improve airflow between plants by spacing and pruning lower shoots',
      'Confirm diagnosis with a local agricultural extension officer before applying any treatment',
    ],
    preventionTips: [
      'Rotate solanaceous crops (tomato, potato, chili) every 2–3 seasons',
      'Apply clean mulch around the plant base to reduce soil splash onto leaves',
    ],
  },
  {
    plantVillageClass: 'Tomato___Late_blight',
    crop: 'Tomato',
    diseaseName: 'Late Blight',
    isHealthy: false,
    symptoms: [
      'Irregular water-soaked dark green to brown patches on leaves',
      'White fuzzy fungal-like growth visible underneath leaves in humid weather',
      'Rapid browning and collapse of leaf tissue during cool, wet periods',
    ],
    recommendedActions: [
      'Isolate and remove infected plant material promptly without composting it',
      'Pause overhead irrigation and monitor neighboring plants closely during high humidity',
      'Seek immediate advice from a local agronomy specialist as late blight spreads rapidly',
    ],
    preventionTips: [
      'Plant resistant tomato varieties suited for your district when available',
      'Ensure good drainage and avoid dense canopy crowding',
    ],
  },
  {
    plantVillageClass: 'Tomato___Bacterial_spot',
    crop: 'Tomato',
    diseaseName: 'Bacterial Spot',
    isHealthy: false,
    symptoms: [
      'Small dark brown water-soaked specks on leaves that may turn greasy',
      'Yellowing around clusters of lesions and occasional leaf drop',
      'Small raised rough spots on green or ripening fruit',
    ],
    recommendedActions: [
      'Avoid working in the field when foliage is wet to prevent spread',
      'Remove severely affected plants and sanitize pruning tools between rows',
      'Consult your nearest Krishi Vigyan Kendra (KVK) or agronomist for approved management options',
    ],
    preventionTips: [
      'Use certified disease-free seeds and healthy transplants',
      'Prefer drip irrigation instead of sprinklers to keep leaves dry',
    ],
  },
  {
    plantVillageClass: 'Tomato___Tomato_Yellow_Leaf_Curl_Virus',
    crop: 'Tomato',
    diseaseName: 'Yellow Leaf Curl Virus',
    isHealthy: false,
    symptoms: [
      'Upward curling and cupping of younger leaves',
      'Yellowing along leaf margins and interveinal areas',
      'Stunted plant growth and reduced flower or fruit set',
    ],
    recommendedActions: [
      'Inspect undersides of leaves for whitefly vectors',
      'Remove and destroy severely stunted infected plants early to protect nearby rows',
      'Consult a local agricultural extension officer for integrated whitefly management',
    ],
    preventionTips: [
      'Use insect-proof net nurseries for young seedlings',
      'Keep field edges free of weeds that shelter whiteflies',
    ],
  },
  {
    plantVillageClass: 'Tomato___healthy',
    crop: 'Tomato',
    diseaseName: 'Healthy Foliage',
    isHealthy: true,
    symptoms: ['Uniform green leaf color with no visible lesions, spots, or curling'],
    recommendedActions: [
      'Continue regular monitoring of lower leaves twice a week',
      'Maintain consistent base-level irrigation matching weather conditions',
    ],
    preventionTips: [
      'Keep balanced nutrition and adequate plant spacing for airflow',
      'Monitor soil moisture before irrigating to avoid waterlogging',
    ],
  },
  {
    plantVillageClass: 'Potato___Early_blight',
    crop: 'Potato',
    diseaseName: 'Potato Early Blight',
    isHealthy: false,
    symptoms: [
      'Small brown concentric ring lesions on mature lower leaves',
      'Progressive yellowing and drying of affected leaflets',
    ],
    recommendedActions: [
      'Inspect field humidity and avoid evening overhead irrigation',
      'Remove severely affected foliage after field scouting',
      'Verify with a local extension officer for region-approved disease management',
    ],
    preventionTips: [
      'Follow crop rotation with non-host cereals or legumes',
      'Ensure balanced soil moisture and organic matter',
    ],
  },
  {
    plantVillageClass: 'Potato___Late_blight',
    crop: 'Potato',
    diseaseName: 'Potato Late Blight',
    isHealthy: false,
    symptoms: [
      'Dark brown or purplish blotches along leaf tips and margins',
      'Pale downy growth on the underside during damp mornings',
    ],
    recommendedActions: [
      'Scout neighboring rows daily during cool humid forecasts',
      'Contact a local agronomy expert immediately for verified control measures',
    ],
    preventionTips: [
      'Use certified healthy seed tubers and ensure well-drained ridges',
    ],
  },
  {
    plantVillageClass: 'Rice___Leaf_Blast',
    crop: 'Rice',
    diseaseName: 'Leaf Blast',
    isHealthy: false,
    symptoms: [
      'Spindle-shaped or diamond-shaped lesions with gray centers and brown borders',
      'Lesions may merge and cause drying of large sections of the leaf',
    ],
    recommendedActions: [
      'Avoid excessive nitrogen top-dressing while lesions are actively expanding',
      'Maintain proper water management without prolonged stress',
      'Consult a local paddy specialist or KVK officer to confirm severity',
    ],
    preventionTips: [
      'Use locally recommended blast-tolerant varieties',
      'Avoid overly dense transplanting',
    ],
  },
  {
    plantVillageClass: 'Corn_(maize)___Northern_Leaf_Blight',
    crop: 'Maize',
    diseaseName: 'Northern Leaf Blight',
    isHealthy: false,
    symptoms: [
      'Long cigar-shaped gray-green to tan lesions running parallel to leaf veins',
      'Lower leaves typically show symptoms before spreading upward',
    ],
    recommendedActions: [
      'Monitor canopy humidity after rain events',
      'Discuss hybrid resistance and approved interventions with a local extension officer',
    ],
    preventionTips: [
      'Rotate maize with legumes or oilseeds',
      'Manage infected crop residue after harvest',
    ],
  },
  {
    plantVillageClass: 'Pepper,_bell___Bacterial_spot',
    crop: 'Chili',
    diseaseName: 'Bacterial Spot',
    isHealthy: false,
    symptoms: [
      'Small dark circular water-soaked lesions that turn papery or brown',
      'Leaf yellowing and premature shedding under warm wet weather',
    ],
    recommendedActions: [
      'Avoid handling wet foliage and sanitize field tools',
      'Confirm diagnosis with an agricultural specialist before spraying',
    ],
    preventionTips: [
      'Use healthy seedlings and drip irrigation to reduce leaf wetness',
    ],
  },
  {
    plantVillageClass: 'Grape___Black_rot',
    crop: 'Grape',
    diseaseName: 'Black Rot',
    isHealthy: false,
    symptoms: [
      'Small reddish-brown circular leaf spots with dark margins',
      'Tiny black fungal specks may appear inside older lesions',
    ],
    recommendedActions: [
      'Remove mummified berries and heavily spotted leaves during dry weather',
      'Seek local vineyard advisory support before applying any treatment',
    ],
    preventionTips: [
      'Prune canopy to maximize sunlight penetration and rapid leaf drying',
    ],
  },
];

export const SUPPORTED_CROPS = [
  'Tomato',
  'Rice',
  'Wheat',
  'Cotton',
  'Maize',
  'Potato',
  'Chili',
  'Groundnut',
  'Soybean',
  'Grape',
  'Sugarcane',
  'Onion',
] as const;

export function findDiseaseEntry(predictedClass: string, crop?: string): DiseaseInfoEntry | null {
  const norm = predictedClass.toLowerCase().replace(/[^a-z0-9]/g, '');
  const exact = DISEASE_DATASET.find(
    (entry) =>
      entry.plantVillageClass.toLowerCase().replace(/[^a-z0-9]/g, '') === norm ||
      entry.diseaseName.toLowerCase().replace(/[^a-z0-9]/g, '') === norm
  );
  if (exact) return exact;

  const partial = DISEASE_DATASET.find((entry) => {
    const entryNorm = entry.diseaseName.toLowerCase().replace(/[^a-z0-9]/g, '');
    const sameCrop = !crop || entry.crop.toLowerCase() === crop.toLowerCase();
    return sameCrop && (norm.includes(entryNorm) || entryNorm.includes(norm));
  });
  return partial ?? null;
}

export const CROP_DISEASE_DISCLAIMER =
  'This result is an AI-assisted visual screening based on PlantVillage-aligned reference classes—not a laboratory diagnosis. Always confirm uncertain or severe symptoms with a local agricultural extension officer or Krishi Vigyan Kendra (KVK) before applying chemical treatments.';
