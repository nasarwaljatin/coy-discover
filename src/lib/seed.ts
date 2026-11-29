import type { SeedProfile } from "./types";

type Row = [
  name: string,
  age: number,
  gender: "women" | "men",
  photoIdx: number,
  location: string,
  bio: string,
  interests: string[],
  likesUser: boolean,
];

// 32 mock profiles. 10 of them have already liked the logged-in user so that
// matches can happen during a demo. They are deliberately spread through the
// list so that feed order says nothing about who liked you.
const ROWS: Row[] = [
  ["Aanya", 21, "women", 12, "IIT Delhi", "Physics nerd who bakes on weekends. Will trade cookies for good playlists.", ["Baking", "Astronomy", "Indie music"], false],
  ["Rohan", 22, "men", 14, "BITS Pilani", "Building a robot that makes chai. 40% done.", ["Robotics", "Chai", "Football"], true],
  ["Ishita", 20, "women", 21, "St. Stephen's College", "Debate team captain. I will win the argument about pineapple pizza.", ["Debating", "Poetry", "Pizza"], false],
  ["Kabir", 23, "men", 32, "Bengaluru", "Product designer, amateur climber, professional overthinker.", ["Climbing", "Design", "Coffee"], false],
  ["Meera", 22, "women", 44, "Christ University", "Classical dancer, part-time meme curator.", ["Bharatanatyam", "Memes", "Travel"], true],
  ["Arjun", 21, "men", 46, "IIT Bombay", "Competitive programmer by night, sunrise runner by morning.", ["Running", "Coding", "Anime"], false],
  ["Sara", 20, "women", 50, "Mumbai", "Film student. Ask me about my top 4 on Letterboxd.", ["Films", "Photography", "Thrifting"], false],
  ["Vihaan", 24, "men", 52, "Pune", "Startup guy who actually reads the terms and conditions.", ["Startups", "Cycling", "Books"], true],
  ["Diya", 21, "women", 57, "Lady Shri Ram College", "Economics major, Sunday market regular, plant mom of 14.", ["Plants", "Economics", "Markets"], false],
  ["Aditya", 22, "men", 60, "NIT Trichy", "Guitarist in a band that has played exactly two gigs.", ["Guitar", "Gigs", "Cricket"], false],
  ["Ananya", 23, "women", 63, "Hyderabad", "Data analyst. I make spreadsheets look pretty.", ["Data", "Yoga", "Biryani"], true],
  ["Ishaan", 20, "men", 65, "Ashoka University", "Philosophy student. Yes, I will ask you about free will.", ["Philosophy", "Chess", "Hiking"], false],
  ["Kiara", 22, "women", 68, "Chennai", "Marine biology dreamer stuck in a city with traffic.", ["Ocean", "Scuba", "Sketching"], false],
  ["Reyansh", 21, "men", 71, "Manipal", "Med student who still finds time for street food tours.", ["Medicine", "Street food", "Badminton"], false],
  ["Saanvi", 21, "women", 72, "IIIT Hyderabad", "Making games nobody plays yet. Player two wanted.", ["Game dev", "Pixel art", "Board games"], true],
  ["Dev", 23, "men", 75, "Delhi", "Stand-up comedy open mics every Thursday. Come heckle.", ["Comedy", "Writing", "Momos"], false],
  ["Myra", 20, "women", 79, "Symbiosis Pune", "Law student with strong opinions on oxford commas.", ["Law", "Reading", "Cafes"], false],
  ["Aarav", 22, "men", 80, "VIT Vellore", "Gym in the morning, Netflix at night, balance.", ["Fitness", "Series", "Cooking"], true],
  ["Navya", 22, "women", 83, "Kolkata", "Rabindra sangeet and rock, in that order.", ["Singing", "Rock", "Literature"], false],
  ["Krish", 21, "men", 85, "IIT Madras", "Aerospace engineering. My head is literally in the clouds.", ["Aviation", "Space", "Swimming"], false],
  ["Tara", 23, "women", 88, "Jaipur", "Architect who notices every building's ugly back side.", ["Architecture", "Heritage walks", "Sketching"], true],
  ["Yash", 20, "men", 3, "DTU Delhi", "Sneakerhead with a sneaker budget of zero.", ["Sneakers", "Basketball", "Hip-hop"], false],
  ["Zara", 21, "women", 5, "Miranda House", "History buff. I will drag you to every museum.", ["History", "Museums", "Tea"], false],
  ["Neel", 22, "men", 8, "Ahmedabad", "Kite festival champion three years running (self-declared).", ["Kites", "Food", "Travel"], false],
  ["Riya", 22, "women", 9, "NIFT Delhi", "Fashion student, thrift-flipper, colour theory evangelist.", ["Fashion", "Thrifting", "Art"], true],
  ["Kian", 23, "men", 11, "Goa", "Surf instructor in the season, barista off-season.", ["Surfing", "Coffee", "Beaches"], false],
  ["Avni", 20, "women", 15, "Amity University", "Psychology major. I'm analysing your bio right now.", ["Psychology", "Journaling", "Dogs"], false],
  ["Shaurya", 21, "men", 18, "IIM Indore (IPM)", "Quizzing, finance and an unhealthy love for Maggi.", ["Quizzing", "Finance", "Maggi"], false],
  ["Pari", 21, "women", 24, "Chandigarh", "Painter. Currently in my blue period, literally.", ["Painting", "Galleries", "Lo-fi"], false],
  ["Ayaan", 22, "men", 27, "Jadavpur University", "Writes poems on the metro. Will read one if asked nicely.", ["Poetry", "Metro rides", "Football"], true],
  ["Aditi", 23, "women", 33, "Noida", "Software engineer who bullet-journals her bugs.", ["Coding", "Journaling", "Badminton"], false],
  ["Vivaan", 20, "men", 36, "Lucknow", "Food blogger. Kebabs are a personality trait.", ["Food blogging", "Kebabs", "Urdu poetry"], false],
];

export const SEED_PROFILES: SeedProfile[] = ROWS.map(
  ([name, age, gender, photoIdx, location, bio, interests, likesUser], i) => ({
    id: `p${String(i + 1).padStart(2, "0")}`,
    name,
    age,
    photo: `https://randomuser.me/api/portraits/${gender}/${photoIdx}.jpg`,
    bio,
    location,
    interests,
    likesUser,
  }),
);
