const PAKISTAN_CITIES = [
  { id: 'karachi', name: 'Karachi', province: 'Sindh', lat: 24.8607, lng: 67.0011, radiusKm: 18 },
  { id: 'lahore', name: 'Lahore', province: 'Punjab', lat: 31.5204, lng: 74.3587, radiusKm: 16 },
  { id: 'islamabad', name: 'Islamabad', province: 'ICT', lat: 33.6844, lng: 73.0479, radiusKm: 14 },
  { id: 'rawalpindi', name: 'Rawalpindi', province: 'Punjab', lat: 33.5651, lng: 73.0169, radiusKm: 12 },
  { id: 'faisalabad', name: 'Faisalabad', province: 'Punjab', lat: 31.4504, lng: 73.135, radiusKm: 12 },
  { id: 'multan', name: 'Multan', province: 'Punjab', lat: 30.1575, lng: 71.5249, radiusKm: 12 },
  { id: 'peshawar', name: 'Peshawar', province: 'KP', lat: 34.0151, lng: 71.5249, radiusKm: 12 },
  { id: 'quetta', name: 'Quetta', province: 'Balochistan', lat: 30.1798, lng: 66.975, radiusKm: 10 },
  { id: 'sialkot', name: 'Sialkot', province: 'Punjab', lat: 32.4945, lng: 74.5229, radiusKm: 10 },
  { id: 'gujranwala', name: 'Gujranwala', province: 'Punjab', lat: 32.1877, lng: 74.1945, radiusKm: 10 },
  { id: 'hyderabad', name: 'Hyderabad', province: 'Sindh', lat: 25.396, lng: 68.3578, radiusKm: 10 },
  { id: 'abbottabad', name: 'Abbottabad', province: 'KP', lat: 34.1688, lng: 73.2215, radiusKm: 9 },
  { id: 'bahawalpur', name: 'Bahawalpur', province: 'Punjab', lat: 29.3956, lng: 71.6836, radiusKm: 10 },
  { id: 'sargodha', name: 'Sargodha', province: 'Punjab', lat: 32.0836, lng: 72.6711, radiusKm: 9 },
  { id: 'sukkur', name: 'Sukkur', province: 'Sindh', lat: 27.7052, lng: 68.8574, radiusKm: 8 },
  { id: 'mardan', name: 'Mardan', province: 'KP', lat: 34.1986, lng: 72.0404, radiusKm: 8 },
  { id: 'gujrat', name: 'Gujrat', province: 'Punjab', lat: 32.5731, lng: 74.075, radiusKm: 8 },
  { id: 'rahim_yar_khan', name: 'Rahim Yar Khan', province: 'Punjab', lat: 28.4212, lng: 70.2989, radiusKm: 8 },
  { id: 'okara', name: 'Okara', province: 'Punjab', lat: 30.8081, lng: 73.4458, radiusKm: 8 },
  { id: 'sahiwal', name: 'Sahiwal', province: 'Punjab', lat: 30.6682, lng: 73.1114, radiusKm: 8 }
];

const NICHES = [
  {
    id: 'all',
    label: 'All Local Businesses',
    googleQuery: 'business',
    osmFilters: [
      '["amenity"~"restaurant|cafe|dentist|clinic|pharmacy|doctors|hospital|school|college|bank|driving_school"]',
      '["shop"~"clothes|beauty|hairdresser|electronics|mobile_phone|jewelry|furniture|bakery|car|car_repair|optician|hardware"]',
      '["office"~"estate_agent|lawyer|accountant|travel_agent|company|it|insurance"]',
      '["leisure"~"fitness_centre|sports_centre"]'
    ]
  },
  {
    id: 'dentist',
    label: 'Dentists & Dental Clinics',
    googleQuery: 'dental clinic',
    osmFilters: ['["amenity"="dentist"]', '["healthcare"="dentist"]']
  },
  {
    id: 'clinic',
    label: 'Clinics & Doctors',
    googleQuery: 'medical clinic doctor',
    osmFilters: ['["amenity"~"clinic|doctors"]', '["healthcare"~"clinic|doctor"]']
  },
  {
    id: 'restaurant',
    label: 'Restaurants & Cafes',
    googleQuery: 'restaurant cafe',
    osmFilters: ['["amenity"~"restaurant|cafe|fast_food"]']
  },
  {
    id: 'salon',
    label: 'Salons, Spas & Beauty',
    googleQuery: 'beauty salon spa barber',
    osmFilters: ['["shop"~"beauty|hairdresser"]']
  },
  {
    id: 'gym',
    label: 'Gyms & Fitness Centers',
    googleQuery: 'gym fitness center',
    osmFilters: ['["leisure"~"fitness_centre|sports_centre"]']
  },
  {
    id: 'real_estate',
    label: 'Real Estate & Property',
    googleQuery: 'real estate property dealer',
    osmFilters: ['["office"="estate_agent"]']
  },
  {
    id: 'school',
    label: 'Schools & Academies',
    googleQuery: 'school academy tuition',
    osmFilters: ['["amenity"~"school|college|training|language_school"]']
  },
  {
    id: 'hotel',
    label: 'Hotels & Guest Houses',
    googleQuery: 'hotel guest house',
    osmFilters: ['["tourism"~"hotel|guest_house|hostel"]']
  },
  {
    id: 'auto',
    label: 'Car Dealers & Workshops',
    googleQuery: 'car dealer auto workshop',
    osmFilters: ['["shop"~"car|car_repair|motorcycle"]']
  },
  {
    id: 'clothing',
    label: 'Clothing & Boutiques',
    googleQuery: 'clothing boutique garment store',
    osmFilters: ['["shop"~"clothes|boutique|tailor|shoes"]']
  },
  {
    id: 'electronics',
    label: 'Electronics & Mobile Shops',
    googleQuery: 'electronics mobile phone shop',
    osmFilters: ['["shop"~"electronics|mobile_phone|computer"]']
  },
  {
    id: 'pharmacy',
    label: 'Pharmacies & Medical Stores',
    googleQuery: 'pharmacy medical store',
    osmFilters: ['["amenity"="pharmacy"]', '["healthcare"="pharmacy"]']
  },
  {
    id: 'bakery',
    label: 'Bakeries & Sweets',
    googleQuery: 'bakery sweet shop',
    osmFilters: ['["shop"~"bakery|confectionery|pastry"]']
  },
  {
    id: 'travel',
    label: 'Travel Agencies',
    googleQuery: 'travel agency tour operator',
    osmFilters: ['["office"="travel_agent"]', '["shop"="travel_agency"]']
  },
  {
    id: 'furniture',
    label: 'Furniture & Interior',
    googleQuery: 'furniture store interior design',
    osmFilters: ['["shop"~"furniture|interior_decoration"]']
  },
  {
    id: 'lawyer',
    label: 'Lawyers & Law Firms',
    googleQuery: 'law firm lawyer advocate',
    osmFilters: ['["office"="lawyer"]']
  }
];

function getCityById(cityId) {
  return PAKISTAN_CITIES.find((c) => c.id === cityId) || PAKISTAN_CITIES[0];
}

function getNicheById(nicheId) {
  return NICHES.find((n) => n.id === nicheId) || NICHES[0];
}

module.exports = {
  PAKISTAN_CITIES,
  NICHES,
  getCityById,
  getNicheById
};
