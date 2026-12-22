/**
 * Default configuration & curated memory exhibits for Danah's 3D Museum.
 *
 * When you are ready to bake real photos & videos permanently into the project:
 * 1. Drop your files into ./assets/media/ (e.g., 01-beginning.jpg, 05-motion.mp4)
 * 2. Update the `mediaSrc` and `mediaType` ('image' or 'video') below, OR
 *    simply upload them directly inside the built-in "Curator Studio" drawer!
 */

export const FINALE_PRESETS = {
  memories: {
    question: 'Danah, will you make a million more memories with me? 🥺❤️',
    teases: [
      'are you sure about that button? 😅',
      'i’m on one knee right here… 🥺',
      'both knees then? 😭',
      'okay Danah, there’s only one right answer ❤️',
    ],
    letterHeading: 'Forever starts right here, Danah.',
    letterBody:
      'Every frame in this little museum is a reminder of how much brighter my days are with you in them.\n\nThank you for your laugh, your kindness, and every small moment that somehow became my favorite memory. This is only the first wing — I can’t wait to fill the next ones with you.',
  },
  girlfriend: {
    question: 'Danah, will you be my girlfriend? 🥺❤️',
    teases: [
      'you said "properly" 😂',
      'i’m on one knee 😅',
      'both knees then? 😭',
      'come on Danah, look at how big Yes is now ❤️',
    ],
    letterHeading: 'You just made me the happiest person.',
    letterBody:
      'I didn’t want to ask you over a plain text message — you deserve a whole gallery of moments just for you.\n\nHere’s to our dates, our late-night talks, our photos together, and every adventure waiting for us next.',
  },
  valentine: {
    question: 'Danah, will you be my Valentine? 🥺❤️',
    teases: [
      'wait… did you misclick? 😅',
      'i built a whole museum for this 😂',
      'still trying to press No? 😭',
      'fine, I made it easy for you ❤️',
    ],
    letterHeading: 'Happy Valentine’s Day, Danah.',
    letterBody:
      'Out of all the places in the world, my favorite place will always be wherever you are.\n\nThank you for being my favorite person and my sweetest memory.',
  },
};

export function createDefaultConfig() {
  return {
  "museumTitle": "Our Museum",
  "recipientName": "Danah",
  "senderName": "7oda",
  "landingSubtitle": "Walk through our museum filled with every favorite photo, video, and quiet moment — made just for you, Danah.",
  "speechBubble": "love you forever",
  "dates": {
    "metDate": "2026-01-10",
    "recipientBirthday": "2005-06-16",
    "senderBirthday": "2005-12-05",
    "isPlaceholder": false
  },
  "finale": {
    "question": "Danah, will you make a million more memories with me? 🥺❤️",
    "teases": [
      "are you sure about that button? 😅",
      "i’m on one knee right here… 🥺",
      "both knees then? 😭",
      "okay Danah, there’s only one right answer ❤️"
    ],
    "letterHeading": "Forever starts right here, Danah.",
    "letterBody": "كل صورة و كل حاجة ف المكان دا اتعملت بكل حب عشانك انت عشان لو احنا مش مع بعض تفتحى و تلفى مع شخصيتى الخيالية و كأنك معايا بالضبط . كل صورة ليها حكاية عندى و ذكرى حلوة . كل الايام معاكى جميلة اتمنى ايامك كلها تبقى ف سعادة و متهنية و تبقى دايما مبسوطة , كل يوم بيعدى ببقا متأكد اكتر ان انت الانسانة اللى قلبى اختارها  و مختارش غيرها ابداا . دايما بدعى ربنا تبقى من نصيبى و نبقا لبعض . و لحد اللحظة دى ما تيجى سايبلك المكان دا . وعاوزك  تبقى عارفة انا بحبك قد اى زى منا عارف انت بتحبينى قد اى ❤️❤️❤️❤️❤️❤️❤️"
  },
  "exhibits": [
    {
      "id": "ex-01",
      "number": "01",
      "title": "The Beginning",
      "date": "Chapter One",
      "note": "هنا كنا لسا متعرفين بقالنا حبة و ابتديت انا المح و بتاع و كانت ليلة العيد و انا كنت ف حجز ,,, المهم ان اليوم دا هو بالنسبالى بداية كل حاجة .. بداية احلى حاجة حصلت ف حياتى . اليوم اللى اعترفتى فيه بمشاعرك . و لو كان حبى ليكى عادى او مجرد اعجاب ف بعد اليوم دا بقا حب مش طبيعى . مقدرش ابدا انسى اليوم دا و لا انسى انا كنت حاسس بايه 👌😊",
      "frameStyle": "walnut",
      "theme": "dawn",
      "kind": "image",
      "mediaSrc": "./assets/media/1.jpg",
      "wall": "west",
      "slotIndex": 0
    },
    {
      "id": "ex-02",
      "number": "02",
      "title": "First Real Laugh",
      "date": "A Golden Moment",
      "note": "الصورة دى انا حطيتهالك قبل كدة ف ويبسايت عيد ميلادك لكن انا بحبها اوى ف هسيبها هنا تاانى . بقرتى المفضلةةة😁😁😁😁😍",
      "frameStyle": "brass",
      "theme": "amber",
      "kind": "image",
      "mediaSrc": "./assets/media/2.jpg",
      "wall": "west",
      "slotIndex": 1
    },
    {
      "id": "ex-03",
      "number": "03",
      "title": "Little Things I Love",
      "date": "Everyday Magic",
      "note": "دى الرسمة اللى رسمتهالك مخصوص و خليتك تغيرى الخلفية . بحب الرسمة دى جداااا عشان دى اول رسمة ارسمهالك مخصوص عشان كدة مكانتها عندى غالية ",
      "frameStyle": "black",
      "theme": "linen",
      "kind": "image",
      "mediaSrc": "./assets/media/3.jpg",
      "wall": "west",
      "slotIndex": 2
    },
    {
      "id": "ex-04",
      "number": "04",
      "title": "A Moment in Motion",
      "date": "From My Notes",
      "note": "السكرين دى بقا من النوتة اللى كنت بكتبها ف الاول عشان مكنتش عارف لسا اى مشاعرك من ناحيتى ف كنت بكتب فيها كل حاجة بتيجى ف بالى .. و اكتر حاجة عجبانى فيهم هى السكرين دى عشان فيها صورة العيون اللى سحرتنى 😉😉🫡. لذيذة و كل حاجة قولتها كانت صادقة و طالعة من القلب بجد .",
      "frameStyle": "black",
      "theme": "film",
      "kind": "image",
      "mediaSrc": "./assets/media/4.jpg",
      "wall": "west",
      "slotIndex": 3
    },
    {
      "id": "ex-05",
      "number": "05",
      "title": "Late Night Talks",
      "date": "After Midnight",
      "note": "الصورة دى بقا بحبها جدا بس على الؤغم من كدة . بكرهها اوى 😂😂. عشان دى من الصور اللى بعتيهالى و انت ف المصيف و الفترة دى مكنتش طايقك معرفش ليه مع انك ملاك يعنى 😒. بس بحب الصورة دى اوى . و الحقيقة ان انا كل فترة اما بتوحشينى بقعد ابص ف الصور بتاعتك و ببتسم تلقائى . لدرجة ابتدي احس انى اتجننت .",
      "frameStyle": "brass",
      "theme": "midnight",
      "kind": "image",
      "mediaSrc": "./assets/media/5.jpg",
      "wall": "east",
      "slotIndex": 0
    },
    {
      "id": "ex-06",
      "number": "06",
      "title": "Favorite Snapshot",
      "date": "Forever Saved",
      "note": "نفس اليوم بتاع الخروجة . صورة عادية بس قولت اسيبهالك عشان تشوفينى عادى 😁😁😁😁😁",
      "frameStyle": "walnut",
      "theme": "rose",
      "kind": "image",
      "mediaSrc": "./assets/media/6.jpg",
      "wall": "east",
      "slotIndex": 1
    },
    {
      "id": "ex-07",
      "number": "07",
      "title": "Golden Hour",
      "date": "Sunlight & Calm",
      "note": "دا هنا هبل . لما كنت خارج مع صحابى ف الزمالك و بتاع بس الفترة دى مكنتش بكلمك كنت مدايقانى ف حاجة . بس مع ذلك كنت بصور فيديوهات عبيطة عشان ابعتهالك بعدين . حتى و انا مشغول ف اى حاجة كنت بتبقى ف بالى انت الحاجة الوحيدة اللى مهما انشغلت او نسيت او او او . انت الحاجة الوحيدة اللى كنت ثابتة ف بالى .",
      "frameStyle": "brass",
      "theme": "sunset",
      "kind": "video",
      "mediaSrc": "./assets/media/7.mp4",
      "wall": "east",
      "slotIndex": 2
    },
    {
      "id": "ex-08",
      "number": "08",
      "title": "Our Soundtrack Clip",
      "date": "Video Memory",
      "note": "دا اليوم اللى كنت تعبانة فيه . و مشينا علطول بعد الجامعة و خدت بالى انك تعبانة و كنت قلقان عليكى ف نزلت معاكى ووصلتك لحد ما ركبتى التوكتوك . مقدرش انسى اليوم دا كنت فعلا خايف عليكى بجد. و بعد ما وصلتى بعتلك الفيديو دا كنت انا لسا ف الشارع موصلتش .بس كله يهون عشان خاطر دندوون 😊😊",
      "frameStyle": "walnut",
      "theme": "reel",
      "kind": "video",
      "mediaSrc": "./assets/media/8.mp4",
      "wall": "east",
      "slotIndex": 3
    },
    {
      "id": "ex-hero",
      "number": "★",
      "title": "My Favorite Memory of Us",
      "date": "Centerpiece Exhibit",
      "note": "دى احلى ذكرى بالنسبالى يوم عيد ميلادك و اللى انا كنتمححضرله من فترة مش قليلة بس الترتيبات باظت ف اضطريت اتصرف و ف الاخر دا اللى حصل . جبتلك نوتة الرسم و دى غالية عندى اوى و اغلب الرسومات اللى فيها كانت ليكى اصلا . و جبت رواية بحبها جدا و عجبتنى , و البوكيه الحلو دا . الصراحة كنت هجيب بوكيه حقيقى بس السبب اللى خلانى اجيب البوكيه دا . اولا انه هاند ميد و مش هيبوظ ابدا و هيعيش معاكى علطول عشان تفضلى علطول فاكرانى .. و السبب التانى ان منال زميلتنا كانت بتعملهم و دا هيوفر وقت عشان مكانش فى وقت خالص ..... بحب كل تفصيلة ف اليوم من اول التحضيرات لحد الوقت اللى قضيناه سوا و الويب سايت اللى كنت عاملهولك . اليوم دا جميل اوى بالنسبالى ,",
      "frameStyle": "brass",
      "theme": "signature",
      "kind": "image",
      "mediaSrc": "./assets/media/special.jpg",
      "wall": "hero",
      "slotIndex": 0
    },
    {
      "id": "ex-cinema",
      "number": "09",
      "title": "Still Choosing You",
      "date": "Gallery Back Wall",
      "note": "تانى رسمة ارسمهالك , مش عارف انت عملتى فيا اى 😒😒",
      "frameStyle": "black",
      "theme": "ocean",
      "kind": "image",
      "mediaSrc": "./assets/media/9.jpg",
      "wall": "north-left",
      "slotIndex": 0
    },
{
  "id": "ex-fav-01",
  "number": "F1",
  "title": "Fav Moment 1",
  "date": "Fav Moments",
  "note": "",
  "frameStyle": "walnut",
  "theme": "rose",
  "kind": "image",
  "mediaSrc": "./assets/media/fav-01.jpg",
  "wall": "fav",
  "slotIndex": 0
},
{
  "id": "ex-fav-02",
  "number": "F2",
  "title": "Fav Moment 2",
  "date": "Fav Moments",
  "note": "",
  "frameStyle": "brass",
  "theme": "rose",
  "kind": "image",
  "mediaSrc": "./assets/media/fav-02.jpg",
  "wall": "fav",
  "slotIndex": 1
},
{
  "id": "ex-fav-03",
  "number": "F3",
  "title": "Fav Moment 3",
  "date": "Fav Moments",
  "note": "",
  "frameStyle": "black",
  "theme": "rose",
  "kind": "image",
  "mediaSrc": "./assets/media/fav-03.jpg",
  "wall": "fav",
  "slotIndex": 2
},
{
  "id": "ex-fav-04",
  "number": "F4",
  "title": "Fav Moment 4",
  "date": "Fav Moments",
  "note": "",
  "frameStyle": "walnut",
  "theme": "rose",
  "kind": "image",
  "mediaSrc": "./assets/media/fav-04.jpg",
  "wall": "fav",
  "slotIndex": 3
},
{
  "id": "ex-fav-05",
  "number": "F5",
  "title": "Fav Moment 5",
  "date": "Fav Moments",
  "note": "",
  "frameStyle": "brass",
  "theme": "rose",
  "kind": "image",
  "mediaSrc": "./assets/media/fav-05.jpg",
  "wall": "fav",
  "slotIndex": 4
},
{
  "id": "ex-fav-06",
  "number": "F6",
  "title": "Fav Moment 6",
  "date": "Fav Moments",
  "note": "",
  "frameStyle": "black",
  "theme": "rose",
  "kind": "image",
  "mediaSrc": "./assets/media/fav-06.jpg",
  "wall": "fav",
  "slotIndex": 5
},
{
  "id": "ex-fav-07",
  "number": "F7",
  "title": "Fav Moment 7",
  "date": "Fav Moments",
  "note": "",
  "frameStyle": "walnut",
  "theme": "rose",
  "kind": "image",
  "mediaSrc": "./assets/media/fav-07.jpg",
  "wall": "fav",
  "slotIndex": 6
},
{
  "id": "ex-fav-08",
  "number": "F8",
  "title": "Fav Moment 8",
  "date": "Fav Moments",
  "note": "",
  "frameStyle": "brass",
  "theme": "rose",
  "kind": "video",
  "mediaSrc": "./assets/media/fav-08.mp4",
  "wall": "fav",
  "slotIndex": 7
},
{
  "id": "ex-fav-09",
  "number": "F9",
  "title": "Fav Moment 9",
  "date": "Fav Moments",
  "note": "",
  "frameStyle": "black",
  "theme": "rose",
  "kind": "image",
  "mediaSrc": "./assets/media/fav-09.jpg",
  "wall": "fav",
  "slotIndex": 8
},
{
  "id": "ex-fav-10",
  "number": "F10",
  "title": "Fav Moment 10",
  "date": "Fav Moments",
  "note": "",
  "frameStyle": "walnut",
  "theme": "rose",
  "kind": "image",
  "mediaSrc": "./assets/media/fav-10.jpg",
  "wall": "fav",
  "slotIndex": 9
},
{
  "id": "ex-fav-11",
  "number": "F11",
  "title": "Fav Moment 11",
  "date": "Fav Moments",
  "note": "",
  "frameStyle": "brass",
  "theme": "rose",
  "kind": "image",
  "mediaSrc": "./assets/media/fav-11.jpg",
  "wall": "fav",
  "slotIndex": 10
},
{
  "id": "ex-fav-12",
  "number": "F12",
  "title": "Fav Moment 12",
  "date": "Fav Moments",
  "note": "",
  "frameStyle": "black",
  "theme": "rose",
  "kind": "video",
  "mediaSrc": "./assets/media/fav-12.mp4",
  "wall": "fav",
  "slotIndex": 11
},
{
  "id": "ex-fav-13",
  "number": "F13",
  "title": "Fav Moment 13",
  "date": "Fav Moments",
  "note": "",
  "frameStyle": "walnut",
  "theme": "rose",
  "kind": "image",
  "mediaSrc": "./assets/media/fav-13.jpg",
  "wall": "fav",
  "slotIndex": 12
},
{
  "id": "ex-fav-14",
  "number": "F14",
  "title": "Fav Moment 14",
  "date": "Fav Moments",
  "note": "",
  "frameStyle": "brass",
  "theme": "rose",
  "kind": "image",
  "mediaSrc": "./assets/media/fav-14.jpg",
  "wall": "fav",
  "slotIndex": 13
},
{
  "id": "ex-fav-15",
  "number": "F15",
  "title": "Fav Moment 15",
  "date": "Fav Moments",
  "note": "",
  "frameStyle": "black",
  "theme": "rose",
  "kind": "video",
  "mediaSrc": "./assets/media/fav-15.mp4",
  "wall": "fav",
  "slotIndex": 14
},
{
  "id": "ex-fav-16",
  "number": "F16",
  "title": "Fav Moment 16",
  "date": "Fav Moments",
  "note": "",
  "frameStyle": "walnut",
  "theme": "rose",
  "kind": "image",
  "mediaSrc": "./assets/media/fav-16.jpg",
  "wall": "fav",
  "slotIndex": 15
},
{
  "id": "ex-fav-17",
  "number": "F17",
  "title": "Fav Moment 17",
  "date": "Fav Moments",
  "note": "",
  "frameStyle": "brass",
  "theme": "rose",
  "kind": "image",
  "mediaSrc": "./assets/media/fav-17.jpg",
  "wall": "fav",
  "slotIndex": 16
}
  ],
  "musicSrc": "./assets/media/Ed Sheeran - Perfect.mp3",
  "musicVolume": 0.45
};
}
