(() => {
  const DEFAULT_LANGUAGE = "zh-TW";
  const SUPPORTED_LANGUAGES = Object.freeze(["zh-TW", "en", ...Object.keys(window.ACTIVITY_FORMATS || {})]);

  const STATUS_LABELS = Object.freeze({
    photo: localized("活動相片", "Photos"),
    document: localized("手冊頁面", "Handbook page"),
    placeholder: localized("待補照片", "Coming soon"),
  });

  const FILTER_DEFINITIONS = Object.freeze([
    { id: "all", label: localized("全部活動", "All events") },
    { id: "service", label: localized("公益例會", "Service") },
    { id: "governance", label: localized("會務例會", "Chapter events") },
    { id: "fellowship", label: localized("聯誼例會", "Fellowship") },
    { id: "vocational", label: localized("職業例會", "Careers") },
    { id: "sports", label: localized("運動例會", "Sports") },
  ]);

  const EVENT_CATEGORIES = Object.freeze({
    "2025-06": ["governance"],
    "2025-07": ["governance", "fellowship"],
    "2025-08": ["governance"],
    "2025-09": ["fellowship", "vocational"],
    "2025-10": ["sports"],
    "2025-11-textile": ["vocational"],
    "2025-11-blood": ["service"],
    "2025-11-blockchain": ["vocational"],
    "2025-12": ["service"],
    "2026-01": ["governance"],
    "2026-02": ["governance", "fellowship"],
    "2026-03": ["governance", "fellowship"],
    "2026-04": ["service", "sports"],
    "2026-05": ["vocational"],
    "2026-06": ["governance"],
  });

  function localized(zhTw, en) {
    return Object.freeze({
      "zh-TW": zhTw,
      en,
      ...window.ACTIVITY_TRANSLATIONS?.[en],
    });
  }

  function padNumber(value) {
    return String(value).padStart(2, "0");
  }

  function formatEventLabel(year, month) {
    return `${year}.${padNumber(month)}`;
  }

  function createImageAsset(src, alt, options = {}) {
    return {
      kind: "image",
      src,
      alt,
      ...options,
    };
  }

  function createVideoAsset(src, alt, options = {}) {
    return {
      kind: "video",
      src,
      alt,
      ...options,
    };
  }

  function createLocalizedLink(zhTwLabel, enLabel, url, options = {}) {
    return {
      label: localized(zhTwLabel, enLabel),
      url,
      ...options,
    };
  }

  function localizedList(...entries) {
    return entries.map(([zhTw, en]) => localized(zhTw, en));
  }

  // Each caption also describes its photo to readers using assistive technology.
  function galleryImage(src, zh, en) {
    const caption = localized(zh, en);
    return createImageAsset(src, caption, { caption });
  }

  function galleryVideo(src, poster, zh, en) {
    const caption = localized(zh, en);
    return createVideoAsset(src, caption, { poster, caption });
  }

  function createEvent(config) {
    return {
      links: [],
      activityBlocks: [],
      ...config,
    };
  }

  function createPhotoEvent({ coverSrc, coverAlt, gallery, ...event }) {
    return createEvent({
      ...event,
      visualMode: "photo",
      cover: createImageAsset(coverSrc, coverAlt),
      gallery,
    });
  }

  function isLocalizedValue(value) {
    if (!value || Array.isArray(value) || typeof value !== "object") {
      return false;
    }

    const keys = Object.keys(value);

    return (
      "zh-TW" in value && "en" in value &&
      keys.every((key) => SUPPORTED_LANGUAGES.includes(key))
    );
  }

  function resolveLocalizedValue(value, language) {
    if (isLocalizedValue(value)) {
      return value[language] ?? value.en;
    }

    if (Array.isArray(value)) {
      return value.map((item) => resolveLocalizedValue(item, language));
    }

    if (value && typeof value === "object") {
      return Object.entries(value).reduce((result, [key, entryValue]) => {
        result[key] = resolveLocalizedValue(entryValue, language);
        return result;
      }, {});
    }

    return value;
  }

  function createFrameCountLabel(count, language) {
    const format = window.ACTIVITY_FORMATS?.[language];
    if (format) return format.photos.replace("{count}", count);
    return language === "en" ? `${count} photos` : `${count} 張照片`;
  }

  function normalizeEvent(rawEvent, language) {
    const event = resolveLocalizedValue(rawEvent, language);
    const label = formatEventLabel(event.year, event.month);
    const statusLabel = resolveLocalizedValue(STATUS_LABELS[event.visualMode], language);
    const dateLabel = event.date || label;
    const pages = event.handbookEnd ? event.handbookPage + "–" + event.handbookEnd : event.handbookPage;
    const format = window.ACTIVITY_FORMATS?.[language];
    const availability = format ? format.bookLink.replace("{page}", pages) : language === "en"
      ? (event.handbookEnd ? "Handbook, pages " : "Handbook, page ") + pages
      : "交接手冊第 " + pages + " 頁";

    return {
      ...event,
      categories: EVENT_CATEGORIES[event.id] || [],
      label,
      dateLabel,
      statusLabel,
      frameCountLabel: event.frameCountLabel || createFrameCountLabel(event.gallery.length, language),
      availability,
    };
  }

  const activityEvents = [
    createPhotoEvent({
      id: "2025-06",
      year: 2025,
      month: 6,
      order: 1,
      title: localized("北區與新北區聯合交接典禮・九份畢旅", "Joint Handover and Jiufen Trip"),
      subtitle: localized("交接一結束，幹部們就出發去九份過夜。", "After the ceremony, the officers headed to Jiufen for the night."),
      folder: localized("6月活動＿交接典禮＆九份畢旅", "June Activities — Handover Ceremony & Jiufen Trip"),
      date: localized("2025/6/28 聯合交接典禮・2025/6/28-29 九份畢旅", "2025/6/28 Joint Handover Ceremony · 2025/6/28-29 Jiufen Trip"),
      dateRange: "2025/6/28-29",
      location: localized("九份老街、阿妹茶樓", "Jiufen Old Street and A-Mei Tea House"),
      handbookPage: 18,
      handbookEnd: 19,
      coverSrc: "assets/photos/annual-2025-06-01.jpg",
      coverAlt: localized("交接典禮大合照", "Both chapters at the handover"),
      summary: localized(
        "6 月 28 日，婉華接任北區分會長，詠文接任新北區分會長。兩人上任後合辦的第一場活動，就是幹部畢旅。\n\n我們在九份老街一路吃著小吃，逛累了就到阿妹茶樓坐下來喝茶。白天才穿著正裝站好拍大合照，晚上又在紅燈籠底下擠進同一張照片。",
        "On June 28, Hannah became president of Taipei North and Victoria took over in New Taipei. Their first outing together as presidents was an overnight trip to Jiufen with the officers.\n\nWe sampled snacks along Old Street and stopped for tea at A-Mei Tea House. A few hours after posing for the formal handover portrait, we squeezed into another group photo under the red lanterns.",
      ),
      gallery: [
        galleryImage("assets/photos/june-handover-handbook-cover.jpg", "雙北幹部和分會旗", "Officers with the chapter flags"),
        galleryImage("assets/photos/annual-2025-06-01.jpg", "交接典禮大合照", "Both chapters at the handover"),
        galleryImage("assets/photos/annual-2025-06-02.jpg", "台前合影", "On stage at the ceremony"),
        galleryImage("assets/photos/annual-2025-06-03.jpg", "典禮致詞", "Addressing the two chapters"),
        galleryImage("assets/photos/annual-2025-06-04.jpg", "兩位會長在主席桌前", "The two presidents at the head table"),
        galleryImage("assets/photos/annual-2025-06-05.jpg", "九份路上自拍", "A selfie in Jiufen"),
        galleryImage("assets/photos/june-handover-handbook-page-web.jpg", "交接手冊第 18 頁", "Handover handbook, page 18"),
        galleryImage("assets/photos/june-jiufen-handbook-group.jpg", "阿妹茶樓外的紅燈籠", "Under the lanterns at A-Mei Tea House"),
      ],
    }),
    createPhotoEvent({
      id: "2025-07",
      year: 2025,
      month: 7,
      order: 2,
      title: localized("北區新北區聯合幹部訓練", "Leadership Retreat in Yilan"),
      subtitle: localized("白天分組玩水，晚上留在民宿烤肉、唱歌。", "The two chapters spent a weekend together at a guesthouse in Yilan."),
      folder: localized("7月活動＿幹部訓練", "July Activities — Leadership Training"),
      date: "2025/7/19-20",
      location: localized("宜蘭羅東、芯園茶屋", "Luodong and Xinyuan Tea House, Yilan"),
      handbookPage: 20,
      frameCountLabel: localized("4 張照片、2 支影片", "4 photos, 2 videos"),
      coverSrc: "assets/photos/july-training-handbook-cover.jpg",
      coverAlt: localized("宜蘭幹訓合照", "Officers at the Yilan retreat"),
      summary: localized(
        "七月的幹訓，雙北幹部在宜蘭包了一棟民宿。午餐約在羅東吃甕仔雞，下午到芯園茶屋開會，聊聯誼會平常怎麼運作。回到民宿，大家換上泳衣，分組比賽。晚上烤肉，還有人接著唱歌。\n\n隔天要去哪裡，得看天氣。當時幹部備了兩張行程表，一張往南方澳，另一張往冬山河。",
        "The Taipei North and New Taipei officers rented a guesthouse in Yilan for the weekend. We met in Luodong for clay oven chicken, then talked through the running of the fellowship at Xinyuan Tea House. Back at the house we changed into swimsuits for team games. That evening we had a barbecue and sang karaoke.\n\nSunday depended on the weather. The officers drew up two itineraries, one for the coast at Nanfang’ao and one for the Dongshan River.",
      ),
      activityBlocks: [
        {
          date: localized("7 月 19 日｜宜蘭", "July 19 · Yilan"),
          title: localized("羅東午餐、芯園茶屋例會", "Lunch in Luodong and the officers’ meeting"),
          summary: localized("午飯後在芯園茶屋開會，兩點回民宿。", "We met at the tea house after lunch and returned to the guesthouse at two."),
          details: localizedList(
            ["09:00–10:00｜各車出發","09:00–10:00 · Departures by car"],
            ["11:00–12:30｜基隆甕仔雞羅東分店午餐","11:00–12:30 · Lunch at Keelung Wengzai Chicken, Luodong branch"],
            ["13:00–14:00｜芯園茶屋例會","13:00–14:00 · Formal session at Xinyuan Tea House"],
            ["14:00–14:30｜民宿下午茶時光","14:00–14:30 · Afternoon tea at the inn"],
            ["14:30–17:00｜更衣、分組戲水競賽","14:30–17:00 · Change clothes and team water games"],
            ["17:30 起｜烤肉、唱歌、看星星","From 17:30 · Barbecue, karaoke and stargazing"],
          ),
          imageSrc: "assets/photos/july-training-day1-indoor-itinerary.jpg",
          imageAlt: localized("7 月 19 日行程表", "Saturday’s itinerary"),
        },
        {
          date: localized("7 月 20 日｜晴天行程", "July 20 · Fair weather"),
          title: localized("南方澳看海", "The Nanfang’ao coast"),
          summary: localized("天氣好的話，幹部原訂到海邊吃海鮮，傍晚再去內埤海灘。", "The coastal route included a seafood lunch and an evening at Neipi Beach."),
          details: localizedList(
            ["09:00–12:00｜民宿早餐","09:00–12:00 · Breakfast at the inn"],
            ["11:00–11:30｜出發南方澳海灘","11:00–11:30 · Head toward Nanfang'ao Beach"],
            ["午餐｜海珍活海鮮餐廳（太飽可略）","Lunch · Haizhen Live Seafood Restaurant (optional if everyone is too full)"],
            ["13:00–14:00｜喬伊吹吹風或 CASA 海洋 1 館","13:00–14:00 · Qiaoyi Chui Chui Feng cafe or CASA Ocean Hall 1"],
            ["傍晚｜南方澳大橋、豆腐岬一坪海岸窗口碉堡、內埤海水浴場","Evening · Nanfang'ao Bridge, the Tofu Cape coastal bunker window, and Neipi Beach"],
          ),
          imageSrc: "assets/photos/july-training-day2-sunny-itinerary.jpg",
          imageAlt: localized("7 月 20 日晴天行程", "Sunday on the coast"),
        },
        {
          date: localized("7 月 20 日｜雨天備案", "July 20 · Wet weather"),
          title: localized("冬山河畔吃火鍋", "Hot pot by the Dongshan River"),
          summary: localized("下雨就改走冬山河，午餐後有兩個去處，咖啡廳或傳藝園區。", "The rain plan offered a choice after lunch between a café and the traditional arts centre."),
          details: localizedList(
            ["09:00–12:00｜民宿早餐","09:00–12:00 · Breakfast at the inn"],
            ["11:00–11:30｜出發冬山河地區","11:00–11:30 · Head toward the Dongshan River area"],
            ["午餐｜宜蘭湯蒸火鍋店（太飽可略）","Lunch · Yilan Tangzheng Hot Pot (optional if everyone is too full)"],
            ["13:00–14:00｜Woosh Cafe × 半日森或宜蘭傳藝園區","13:00–14:00 · Woosh Cafe x Halfday or the Yilan Traditional Arts Center"],
            ["晚上｜提早回臺北，或回臺北 Sing go! 唱歌","Evening · Return to Taipei early, or head to Sing Go for karaoke"],
          ),
          imageSrc: "assets/photos/july-training-day2-rain-itinerary.jpg",
          imageAlt: localized("7 月 20 日雨天備案", "Sunday’s wet-weather plan"),
        },
      ],
      gallery: [
        galleryImage("assets/photos/july-training-handbook-cover.jpg", "宜蘭幹訓合照", "Officers at the Yilan retreat"),
        galleryImage("assets/photos/july-training-day1-indoor-itinerary.jpg", "7 月 19 日行程表", "Saturday’s itinerary"),
        galleryImage("assets/photos/july-training-day2-sunny-itinerary.jpg", "7 月 20 日晴天行程", "Sunday on the coast"),
        galleryImage("assets/photos/july-training-day2-rain-itinerary.jpg", "7 月 20 日雨天備案", "Sunday’s wet-weather plan"),
        galleryVideo("assets/videos/july-training-reel-01.mp4", "assets/photos/july-training-handbook-cover.jpg", "宜蘭幹訓短片（一）", "Yilan retreat, clip 1"),
        galleryVideo("assets/videos/july-training-reel-02.mp4", "assets/photos/july-training-handbook-cover.jpg", "宜蘭幹訓短片（二）", "Yilan retreat, clip 2"),
      ],
    }),
    createPhotoEvent({
      id: "2025-08",
      year: 2025,
      month: 8,
      order: 3,
      title: localized("五區交接暨菁英論壇", "Five-Chapter Handover and Leadership Forum"),
      subtitle: localized("北區的黃旗、新北區的藍旗，一起出現在五區交接典禮上。", "Five chapters gathered for the handover and a forum on careers."),
      folder: localized("8月五區聯合交接暨菁英論壇", "August Activities — Five-District Handover & Leadership Forum"),
      date: "2025/8/16",
      showLocation: false,
      location: localized("五區聯合活動", "Five-district joint event"),
      handbookPage: 21,
      coverSrc: "assets/photos/aug-forum-meeting-photo.jpg",
      coverAlt: localized("從會場後排看菁英論壇", "The forum from the back row"),
      summary: localized(
        "六月在雙北辦過交接，八月輪到五區一起見面。合照裡一黃一藍兩面旗，黃色是北區，藍色是新北區。婉華和詠文以新任分會長的身分，和各區幹部一起出席。\n\n當天的菁英論壇邀了幾位不同領域的前輩，談他們各自怎麼走進現在的行業。",
        "After the local handover in June, Hannah and Victoria joined officers from all five chapters in August. The two flags in the photo tell you which chapters they represented. Yellow belongs to Taipei North and blue to New Taipei.\n\nAt the forum, speakers from several professions told the scholars how they got their start.",
      ),
      gallery: [
        galleryImage("assets/photos/aug-forum-meeting-photo.jpg", "從會場後排看菁英論壇", "The forum from the back row"),
        galleryImage("assets/photos/aug-forum-group-handbook.jpg", "舉起北區與新北區兩面旗", "The two chapter flags"),
        galleryImage("assets/photos/aug-forum-handbook-page.jpg", "交接手冊第 21 頁", "Handover handbook, page 21"),
      ],
    }),
    createPhotoEvent({
      id: "2025-09",
      year: 2025,
      month: 9,
      order: 4,
      title: localized("扶輪聲林之王", "Rotary Singing Contest"),
      subtitle: localized("下午三點比賽結束，麥克風換台下的人接手。", "When the judging ended at three, the audience took the microphones."),
      folder: localized("9月活動__扶輪聲林之王", "September Activities — Rotary Singing Night"),
      date: "2025/9/20",
      location: localized("浪漫屋視聽歌唱城", "Romantic House KTV"),
      handbookPage: 22,
      coverSrc: "assets/photos/sep-singing-group-photo.jpg",
      coverAlt: localized("浪漫屋舞池前的合照", "By the dance floor at Romantic House"),
      summary: localized(
        "浪漫屋以前是舞廳。鏡面牆、彩色燈光和舞池都還在，九月的「扶輪聲林之王」就在這裡開唱。\n\n前兩個小時，選手輪流上台，評審聽完逐一講評。三點以後開放點歌。算一算，自由歡唱還比正式比賽多了半個小時。",
        "Romantic House still has the mirrors, coloured lights and dance floor of its days as a dance hall. In September it hosted our singing contest.\n\nPeople could decide on the day whether to compete. The judges gave feedback as each singer took a turn. At three the microphones went to the rest of the room. Open karaoke lasted two and a half hours, half an hour longer than the competition.",
      ),
      activityBlocks: [
        {
          title: localized("浪漫屋的下午場", "An afternoon at Romantic House"),
          summary: localized("報名時可以先保留參賽名額，當天再決定要不要上台。", "Registration held a place in the contest. Singers made the final call on the day."),
          details: localizedList(
            ["11:30–12:30｜場佈時間","11:30–12:30 · Setup"],
            ["12:30–13:00｜報到與交流","12:30–13:00 · Check-in and mingling"],
            ["13:00–15:00｜歌唱比賽與評審點評","13:00–15:00 · Contest and judge feedback"],
            ["15:00–17:30｜自由歡唱、拍照打卡","15:00–17:30 · Open singing and photo time"],
            ["17:30–18:00｜收拾場地","17:30–18:00 · Cleanup"],
          ),
          imageSrc: "assets/photos/sep-singing-judges.jpg",
          imageAlt: localized("台下的評審席", "At the judges’ table"),
        },
      ],
      gallery: [
        galleryImage("assets/photos/sep-singing-group-photo.jpg", "浪漫屋舞池前的合照", "By the dance floor at Romantic House"),
        galleryImage("assets/photos/annual-2025-09-02.jpg", "兩人合唱", "A duet on the dance floor"),
        galleryImage("assets/photos/annual-2025-09-03.jpg", "輪到下一位上台", "The next singer takes the stage"),
        galleryImage("assets/photos/annual-2025-09-04.jpg", "比賽當天的雙北合照", "Both chapters at the contest"),
        galleryImage("assets/photos/sep-singing-stage-female.jpg", "聚光燈下的獨唱", "A solo under the lights"),
        galleryImage("assets/photos/sep-singing-stage-male.jpg", "拿起麥克風開唱", "Taking the microphone"),
        galleryImage("assets/photos/sep-singing-award.jpg", "歌唱比賽頒獎", "Presenting the singing awards"),
        galleryImage("assets/photos/sep-singing-judges.jpg", "台下的評審席", "At the judges’ table"),
        galleryImage("assets/photos/sep-singing-handbook-page.jpg", "交接手冊第 22 頁", "Handover handbook, page 22"),
      ],
      links: [
        createLocalizedLink("場地地圖", "Venue map", "https://maps.app.goo.gl/B4XaFm3LydVFTofH7"),
        createLocalizedLink("當年報名表", "Original registration form", "https://forms.gle/gbkruQiwpUwZXbnp6"),
      ],
    }),
    createPhotoEvent({
      id: "2025-10",
      year: 2025,
      month: 10,
      order: 5,
      title: localized("游泳例會", "An Afternoon at Yuquan Pool"),
      subtitle: localized("我們在北門的咖啡廳聽完暖身講座，接著到玉泉公園游泳。", "We met for coffee near Beimen before heading to Yuquan Park for a swim."),
      folder: localized("10月活動_游泳例會", "October Activities — Swimming Meeting"),
      date: "2025/10/12",
      location: localized("漫步藍咖啡台北北門店、玉泉公園溫水游泳池", "Ramble Cafe, Beimen and Yuquan Park Heated Pool"),
      handbookPage: 23,
      coverSrc: "assets/photos/oct-swim-pool-scene-01.jpg",
      coverAlt: localized("玉泉公園溫水游泳池", "Yuquan Park heated pool"),
      summary: localized(
        "游泳例會的第一站是北門的 Ramble Cafe。講師也是獎學生，這次跟大家談的是運動前的暖身和運動傷害的預防。\n\n下午兩點半，我們一起往玉泉公園溫水游泳池出發。這天的相簿裡，同一群人在咖啡廳還穿著便服，到了池邊，有人已經戴著泳帽下水了。",
        "We started at Ramble Cafe near Beimen, where a fellow scholar talked about warming up and avoiding sports injuries. At half past two we packed up and headed to the heated pool in Yuquan Park.\n\nThe photos tell the rest of the story. In the first we’re in our everyday clothes at the café. By the pool, it’s swim caps and goggles.",
      ),
      activityBlocks: [
        {
          title: localized("北門集合，玉泉公園下水", "From Beimen to the pool"),
          summary: localized("集合地點是漫步藍咖啡台北北門店，原訂下午兩點四十分到泳池。", "The group met at Ramble Cafe’s Beimen branch and planned to reach the pool by 2:40 p.m."),
          details: localizedList(
            ["13:00–13:30｜Ramble Cafe 聯誼、報到","13:00–13:30 · Mingling and check-in at Ramble Cafe"],
            ["13:30–14:30｜暖身講座、合照","13:30–14:30 · Talk on warming up and a group photo"],
            ["14:30｜啟程前往玉泉公園溫水游泳池，泳池下水前合照","14:30 · Head to Yuquan Park Heated Pool and take a group photo before entering"],
            ["16:30｜準備換裝","16:30 · Begin changing and packing up"],
            ["17:00｜例會結束、離開泳池","17:00 · Meeting ends and the group leaves the pool"],
          ),
          imageSrc: "assets/photos/oct-swim-group-handbook.jpg",
          imageAlt: localized("手冊裡的咖啡廳合照", "The café photo in the handbook"),
        },
      ],
      gallery: [
        galleryImage("assets/photos/oct-swim-pool-scene-01.jpg", "玉泉公園溫水游泳池", "Yuquan Park heated pool"),
        galleryImage("assets/photos/annual-2025-10-01.jpg", "池邊休息", "A break at the poolside"),
        galleryImage("assets/photos/annual-2025-10-02.jpg", "下水前的暖身講座", "A talk on warming up before a swim"),
        galleryImage("assets/photos/annual-2025-10-03.jpg", "北門 Ramble Cafe 合照", "The group at Ramble Cafe"),
        galleryImage("assets/photos/annual-2025-10-04.jpg", "咖啡廳裡的兩面分會旗", "Both chapter flags at the café"),
        galleryImage("assets/photos/annual-2025-10-05.jpg", "游泳池畔合影", "A poolside portrait"),
        galleryImage("assets/photos/oct-swim-group-handbook.jpg", "手冊裡的咖啡廳合照", "The café photo in the handbook"),
        galleryImage("assets/photos/oct-swim-handbook-page.jpg", "交接手冊第 23 頁", "Handover handbook, page 23"),
      ],
      links: [
        createLocalizedLink("查看 Ramble Cafe", "View Ramble Cafe", "https://maps.app.goo.gl/5d7Wa4Pgqm6RYzXX6?g_st=ipc"),
        createLocalizedLink("查看玉泉公園溫水游泳池", "View Yuquan Park Heated Pool", "https://maps.app.goo.gl/ehB67ymrwqjDD4519?g_st=ipc"),
        createLocalizedLink("閱讀泳池簡介", "Read the pool introduction", "https://taiwantour.net/indoor-play-water/"),
      ],
    }),
    createPhotoEvent({
      id: "2025-11-textile",
      year: 2025,
      month: 11,
      order: 6,
      title: localized("紡織例會", "Sewing Workshop"),
      subtitle: localized("賴綉丹教大家縫的飲料提袋，長了一對鹿角，還有顆紅鼻子。", "Hsiu-Dan Lai taught us to sew a cup carrier with a red-nosed reindeer."),
      folder: localized("11月活動_紡織例會", "November Activities — Textile Meeting"),
      date: "2025/11/8",
      location: localized("臺大集思會議中心 B1 達文西廳", "GIS NTU Convention Center, B1 Da Vinci Hall"),
      handbookPage: 24,
      coverSrc: "assets/photos/annual-2025-11-textile-02.jpg",
      coverAlt: localized("投影片上的提袋樣品", "The cup carrier design on screen"),
      summary: localized(
        "桌上放著毛絨布、剪刀和針線。這天下午要做的，是一只能套在飲料杯上的麋鹿提袋。\n\n教我們的是獎學生賴綉丹。她做過劇場服裝設計，後來創辦瑤池藝術工作室。第一次拿針線的人跟著她一步步縫，最後裝上鹿角和紅鼻子。相簿裡那只提袋，已經套上杯子，可以拎著走了。",
        "There was a pile of fuzzy fabric on the table, alongside scissors, needles and thread. Our project was a reusable carrier for a takeaway drink.\n\nFellow scholar Hsiu-Dan Lai, a former theatre costume designer who founded Yaochi Art Studio, showed us how to sew it. For some of us it was a first attempt at sewing. The antlers and red nose came last. In the photo, the finished carrier already has a cup tucked inside.",
      ),
      activityBlocks: [
        {
          date: localized("講師", "Instructor"),
          title: localized("賴綉丹", "Hsiu-Dan Lai"),
          summary: localized("綉丹畢業於輔仁大學織品服裝設計研究所，做了七年劇場服裝設計，後來成立瑤池藝術工作室。", "Hsiu-Dan studied textile and fashion design at Fu Jen Catholic University. She spent seven years designing costumes for the theatre before founding Yaochi Art Studio."),
          imageSrc: "assets/photos/nov-textile-poster-2025-web.jpg",
          imageAlt: localized("賴綉丹的紡織課海報", "Hsiu-Dan Lai’s workshop poster"),
        },
        {
          title: localized("手作課時間表", "Workshop schedule"),
          summary: localized("例會在集思台大會議中心地下室的達文西廳舉行，從公館站 2 號出口走過去約三分鐘。", "The workshop took place in Da Vinci Hall, a three-minute walk from Exit 2 of Gongguan MRT Station."),
          details: localizedList(
            ["13:00–13:30｜報到・聯誼","13:00–13:30 · Check-in and mingling"],
            ["13:30–14:00｜例會開始・講師簡介","13:30–14:00 · Meeting begins and speaker intro"],
            ["14:00–14:30｜服裝設計與提袋示範","14:00–14:30 · Costume design and a sewing demonstration"],
            ["14:30–16:30｜縫製飲料提袋","14:30–16:30 · Sewing the cup carriers"],
            ["16:30–17:00｜例會結束・場復","16:30–17:00 · Wrap-up and room reset"],
          ),
          imageSrc: "assets/photos/annual-2025-11-textile-03.jpg",
          imageAlt: localized("手作課的桌邊示範", "At the workshop table"),
        },
      ],
      gallery: [
        galleryImage("assets/photos/nov-textile-poster-2025-web.jpg", "賴綉丹的紡織課海報", "Hsiu-Dan Lai’s workshop poster"),
        galleryImage("assets/photos/annual-2025-11-textile-01.jpg", "麋鹿飲料提袋完成了", "The finished reindeer cup carrier"),
        galleryImage("assets/photos/annual-2025-11-textile-02.jpg", "投影片上的提袋樣品", "The cup carrier design on screen"),
        galleryImage("assets/photos/annual-2025-11-textile-03.jpg", "手作課的桌邊示範", "At the workshop table"),
        galleryImage("assets/photos/nov-textile-group-photo.jpg", "和賴綉丹合影", "With Hsiu-Dan Lai"),
        galleryImage("assets/photos/nov-textile-title-1.jpg", "達文西廳裡的手作課", "The workshop in Da Vinci Hall"),
        galleryImage("assets/photos/nov-textile-handbook-page.jpg", "交接手冊第 24 頁", "Handover handbook, page 24"),
      ],
      links: [
        createLocalizedLink("場地地圖", "Venue map", "https://maps.app.goo.gl/hCnKvhhrh1BdjsVJ8"),
        createLocalizedLink("當年報名表", "Original registration form", "https://forms.gle/b2U412D1WRwcAEET7"),
      ],
    }),
    createPhotoEvent({
      id: "2025-11-blood",
      year: 2025,
      month: 11,
      order: 6.1,
      title: localized("捐血例會", "Blood Drive in Xinyi"),
      subtitle: localized("我們和城東扶輪社一起在信義威秀前舉牌，招呼路人捐血。", "Outside Vieshow Cinemas, we held up signs inviting passers-by to give blood."),
      folder: localized("11月活動_捐血例會", "November Activities — Blood Donation Meeting"),
      date: "2025/11/15",
      location: localized("信義威秀", "Vieshow Cinemas Xinyi"),
      handbookPage: 26,
      coverSrc: "assets/photos/nov-blood-donation-group-photo.jpg",
      coverAlt: localized("信義威秀前的捐血攤位", "The blood drive outside Vieshow Cinemas"),
      summary: localized(
        "週六中午，信義威秀前多了幾面捐血宣傳牌。仔細看合照，其中一面寫著「捐血救人，我們需要你」。\n\n這場捐血活動由聯誼會和城東扶輪社合辦。有人捐血，有人在帳篷旁舉牌，向經過的人介紹活動。當天不方便捐血的夥伴，就在攤位上幫忙。",
        "On Saturday at noon, signs went up outside Vieshow Cinemas in Xinyi. One read, “Give blood, save a life. We need you.”\n\nWe ran the drive with the Cheng Tung Rotarians. Some of us gave blood. Others stayed by the tent with signs, explaining the drive to passers-by.",
      ),
      activityBlocks: [
        {
          title: localized("信義威秀前的捐血站", "The blood drive at Vieshow Cinemas"),
          summary: localized("活動從中午十二點到下午三點。提早到場的夥伴，先吃了主委請的點心。", "The drive ran from noon to 3 p.m. The committee chair treated early arrivals to a bite to eat."),
          details: localizedList(
            ["交通｜捷運市政府站或台北 101／世貿站步行可達","On foot from Taipei City Hall or Taipei 101/World Trade Center MRT station"],
            ["捐血紀念品｜電影票、奶茶和小禮物","Donor gifts included cinema tickets and milk tea."],
            ["抽獎獎品｜腳踏車、行李箱等","Raffle prizes included a bicycle and a suitcase."],
          ),
          imageSrc: "assets/photos/annual-2025-11-blood-03.jpg",
          imageAlt: localized("在街頭招呼路人", "Inviting passers-by to donate"),
        },
      ],
      gallery: [
        galleryImage("assets/photos/nov-blood-donation-group-photo.jpg", "信義威秀前的捐血攤位", "The blood drive outside Vieshow Cinemas"),
        galleryImage("assets/photos/annual-2025-11-blood-01.jpg", "捐血志工合照", "Volunteers at the tent"),
        galleryImage("assets/photos/annual-2025-11-blood-02.jpg", "拿著宣傳牌自拍", "A selfie with the signs"),
        galleryImage("assets/photos/annual-2025-11-blood-03.jpg", "在街頭招呼路人", "Inviting passers-by to donate"),
      ],
      links: [
        createLocalizedLink("場地地圖", "Venue map", "https://maps.app.goo.gl/ERQUooqdTfhrkdfj6?g_st="),
        createLocalizedLink("活動聯絡群組（LINE）", "Event LINE group", "https://line.me/ti/g/L5n3PsS3tB"),
      ],
    }),
    createPhotoEvent({
      id: "2025-11-blockchain",
      year: 2025,
      month: 11,
      order: 6.2,
      title: localized("區塊鏈例會", "Blockchain with Larry Tu"),
      subtitle: localized("涂立青拿自己做過的跨境支付系統，說明區塊鏈怎麼用。", "Larry Tu explained blockchain through a cross-border payment system he built."),
      folder: localized("11月活動_區塊鏈例會", "November Activities — Blockchain Meeting"),
      date: "2025/11/29",
      location: localized("臺大集思會議中心 B1 拉斐爾廳", "GIS NTU Convention Center, B1 Raphael Hall"),
      handbookPage: 25,
      coverSrc: "assets/photos/nov-blockchain-award-photo.jpg",
      coverAlt: localized("涂立青與感謝狀", "Larry Tu with his certificate"),
      summary: localized(
        "一筆錢要匯到國外，區塊鏈在其中做了什麼？PaperPlane 創辦人涂立青（Larry Tu）談起他在 2018 年開發的跨境支付系統，說明穩定幣在交易裡的用途。\n\n他也談創業時怎麼決定要做什麼產品、團隊裡有哪些分工。下午四點開放提問，話題也延伸到不同科系的學生可以怎麼入行。",
        "Where does a blockchain come in when money crosses a border? Larry Tu, founder of PaperPlane, explained how his team used stablecoins in a payment system he built in 2018.\n\nHe also described how he chose which products to build and who worked on them. In the afternoon Q&A, the conversation turned to routes into the field from different academic backgrounds.",
      ),
      activityBlocks: [
        {
          date: localized("講師", "Speaker"),
          title: localized("涂立青 Larry Tu", "Larry Tu"),
          summary: localized("涂立青是 PaperPlane 創辦人暨執行長，曾入選《數位時代》2025 年「區塊鏈 30 大影響力人物」。以下是講座海報上列出的三項開發經歷。", "Larry Tu founded PaperPlane and serves as its CEO. Business Next named him one of its 30 influential figures in blockchain in 2025. The event poster highlighted three of his projects."),
          details: localizedList(
            ["2016 年｜開發 Facebook 聊天機器人，健康類排名全球第一，累積超過 20 萬名使用者","2016 · Built a Facebook chatbot that ranked first worldwide in the health category and reached more than 200,000 users."],
            ["2018｜打造跨境穩定幣支付系統，月交易額突破 400 萬美元","2018 · Built a cross-border stablecoin payment system handling over USD 4 million in monthly volume"],
            ["2020｜發展數據與行銷科技平台，服務 Kakao Friends、黑松等品牌","2020 · Developed a data and marketing technology platform serving brands including Kakao Friends and HeySong"],
          ),
          imageSrc: "assets/photos/nov-blockchain-poster-2025-web.jpg",
          imageAlt: localized("涂立青的區塊鏈講座海報", "Larry Tu’s blockchain talk"),
        },
        {
          title: localized("講座與提問時間", "Talk and Q&A"),
          summary: localized("講座在集思台大會議中心拉斐爾廳舉行，從公館站 2 號出口步行約三分鐘。", "The talk took place in Raphael Hall, a three-minute walk from Exit 2 of Gongguan MRT Station."),
          details: localizedList(
            ["13:00–13:30｜報到・聯誼","13:00–13:30 · Check-in and mingling"],
            ["13:30–14:00｜例會開始・講師簡介","13:30–14:00 · Meeting begins and speaker introduction"],
            ["14:00–16:00｜講師講課","14:00–16:00 · Main session"],
            ["16:00–16:30｜提問・討論","16:00–16:30 · Questions and discussion"],
            ["16:30–17:00｜例會結束・場復","16:30–17:00 · Wrap-up and room reset"],
          ),
          imageSrc: "assets/photos/nov-blockchain-award-photo.jpg",
          imageAlt: localized("涂立青與感謝狀", "Larry Tu with his certificate"),
        },
      ],
      gallery: [
        galleryImage("assets/photos/nov-blockchain-poster-2025-web.jpg", "涂立青的區塊鏈講座海報", "Larry Tu’s blockchain talk"),
        galleryImage("assets/photos/annual-2025-11-blockchain-01.jpg", "台前介紹講師", "Introducing the speaker"),
        galleryImage("assets/photos/annual-2025-11-blockchain-02.jpg", "前排的兩面分會旗", "Chapter flags in the front row"),
        galleryImage("assets/photos/annual-2025-11-blockchain-03.jpg", "拉斐爾廳合照", "A group portrait in Raphael Hall"),
        galleryImage("assets/photos/annual-2025-11-blockchain-04.jpg", "大家一起比讚", "Thumbs up across the room"),
        galleryImage("assets/photos/annual-2025-11-blockchain-05.jpg", "從講台看向座位區", "The view from the lectern"),
        galleryImage("assets/photos/annual-2025-11-blockchain-06.jpg", "講座當天的全班合照", "The class on the day of the talk"),
        galleryImage("assets/photos/annual-2025-11-blockchain-07.jpg", "兩人合影", "A portrait of two attendees"),
        galleryImage("assets/photos/annual-2025-11-blockchain-08.jpg", "致贈感謝狀", "Presenting the certificate of appreciation"),
        galleryImage("assets/photos/nov-blockchain-award-photo.jpg", "涂立青與感謝狀", "Larry Tu with his certificate"),
        galleryImage("assets/photos/nov-blockchain-speaker-portrait.jpg", "會場側拍", "A candid moment between sessions"),
        galleryImage("assets/photos/nov-blockchain-group-photo.jpg", "雙北獎學生合照", "Scholars from both chapters"),
        galleryImage("assets/photos/nov-textile-group-1.jpg", "台前合照", "A photo from the front of the room"),
        galleryImage("assets/photos/nov-textile-panel-1.jpg", "講師與雙北夥伴合影", "The speaker and the two chapters"),
      ],
      links: [
        createLocalizedLink("場地地圖", "Venue map", "https://maps.app.goo.gl/hCnKvhhrh1BdjsVJ8"),
        createLocalizedLink("當年報名表", "Original registration form", "https://forms.gle/o4Qxa4bNDUxoRQ239"),
        createLocalizedLink("閱讀講師報導", "Read the speaker profile", "https://web3plus.bnext.com.tw/article/3248?"),
      ],
    }),
    createPhotoEvent({
      id: "2025-12",
      year: 2025,
      month: 12,
      order: 7,
      title: localized("街友送餐公益服務", "Cooking for Neighbours in Taipei"),
      subtitle: localized("這次分組比廚藝，做了台式便當、日式咖哩和韓式泡麵。", "We made Taiwanese lunch boxes, Japanese curry and Korean noodles."),
      folder: localized("12月例會_街友送餐", "December Activities — Meal Service"),
      date: "2025/12/13",
      location: localized("永老師烹飪教室、艋舺公園、台北車站", "Chef Yong Cooking Studio, Monga Park and Taipei Main Station"),
      handbookPage: 27,
      coverSrc: "assets/photos/dec-meals-dec13-group-01.jpg",
      coverAlt: localized("烹飪教室裡的分會旗", "The chapter flags in the kitchen"),
      summary: localized(
        "送餐那天，有人一早就上市場買菜。下午到了永老師烹飪教室，我們分組比廚藝。有人切菜、有人顧爐火，做好的便當一盒一盒排開，擺滿了長桌。\n\n下午五點，廚房收拾好了。大家提著分裝好的晚餐，步行到艋舺公園和台北車站，趁熱送到街友手上。",
        "The shopping started at the market that morning. In the afternoon we split into teams for a cook-off at Chef Yong Cooking Studio. Some of us chopped vegetables while others tended the stoves. By the time we finished packing, the long table was covered in rows of meal boxes.\n\nAt five we cleaned up, picked up the bags and walked to Monga Park and Taipei Main Station to deliver hot dinners to people sleeping rough.",
      ),
      activityBlocks: [
        {
          title: localized("烹飪教室的分工", "In the kitchen"),
          summary: localized("永老師烹飪教室在台北市中正區館前路 36 號 4 樓，從台北車站走路就能到。", "Chef Yong Cooking Studio is on the fourth floor of 36 Guanqian Road, a short walk from Taipei Main Station."),
          details: localizedList(
            ["13:00–13:30｜報到、交流","13:00–13:30 · Check-in and mingling"],
            ["13:30–14:00｜例會開始","13:30–14:00 · Meeting begins"],
            ["14:00–15:30｜分組做台式便當、日式咖哩和韓式泡麵","14:00–15:30 · Teams cook lunch boxes, curry and noodles"],
            ["15:30–16:30｜打包、整隊","15:30–16:30 · Packing and organizing the group"],
            ["16:30–17:00｜場復","16:30–17:00 · Room reset"],
            ["17:00 後｜前往艋舺公園與台北車站送餐","After 17:00 · Head to Monga Park and Taipei Main Station for meal delivery"],
          ),
          imageSrc: "assets/photos/annual-2025-12-06.jpg",
          imageAlt: localized("便當排滿了長桌", "Rows of meal boxes across the table"),
        },
      ],
      gallery: [
        galleryImage("assets/photos/dec-meals-dec13-group-01.jpg", "烹飪教室裡的分會旗", "The chapter flags in the kitchen"),
        galleryImage("assets/photos/annual-2025-12-01.jpg", "提著晚餐出發", "Heading out with dinner"),
        galleryImage("assets/photos/annual-2025-12-02.jpg", "在投影幕前集合", "Gathering by the projector"),
        galleryImage("assets/photos/annual-2025-12-03.jpg", "送餐前的合照", "Before the meal deliveries"),
        galleryImage("assets/photos/annual-2025-12-04.jpg", "街頭送餐", "Handing out dinners"),
        galleryImage("assets/photos/annual-2025-12-05.jpg", "打包好的餐袋", "Bags packed for delivery"),
        galleryImage("assets/photos/annual-2025-12-06.jpg", "便當排滿了長桌", "Rows of meal boxes across the table"),
        galleryImage("assets/photos/annual-2025-12-07.jpg", "爐台前分工", "Sharing the work at the stoves"),
        galleryImage("assets/photos/annual-2025-12-08.jpg", "切菜備料", "Chopping vegetables"),
        galleryImage("assets/photos/annual-2025-12-09.jpg", "料理小組合照", "One of the cooking teams"),
        galleryImage("assets/photos/annual-2025-12-10.jpg", "兩區夥伴在教室集合", "Both chapters in the cooking studio"),
        galleryImage("assets/photos/annual-2025-12-11.jpg", "全體廚房合照", "Everyone together in the kitchen"),
        galleryImage("assets/photos/annual-2025-12-12.jpg", "端出一大盆切好的番茄", "A bowl full of chopped tomatoes"),
        galleryImage("assets/photos/annual-2025-12-13.jpg", "今天的青菜和番茄", "Greens and tomatoes for dinner"),
        galleryImage("assets/photos/dec-meals-dec13-hosts-01.jpg", "主持人說明分工", "The hosts explain the tasks"),
        galleryImage("assets/photos/dec-meals-dec13-prep-group-01.jpg", "備料組合照", "The prep team"),
        galleryImage("assets/photos/dec-meals-dec13-prep-cutting-01.jpg", "砧板上的青菜", "Greens on the chopping board"),
        galleryImage("assets/photos/dec-meals-dec13-hosts-02.jpg", "站在料理台前的主持人", "The hosts at the kitchen counter"),
        galleryImage("assets/photos/dec-meals-handbook-cover.jpg", "手冊裡的志工合照", "The volunteer portrait in the handbook"),
        galleryImage("assets/photos/dec-meals-handbook-group-2.jpg", "送餐紀錄節選", "An excerpt from the meal delivery report"),
        galleryImage("assets/photos/dec-meals-handbook-service.jpg", "手冊中的活動照片", "A photo from the handbook"),
      ],
      links: [
        createLocalizedLink("場地地圖", "Venue map", "https://maps.app.goo.gl/VfwSR3GRD5gUH6u76?g_st=ipc"),
        createLocalizedLink("當年報名表", "Original registration form", "https://forms.gle/9XZmuUSPUrEJdc9u6"),
      ],
    }),
    createPhotoEvent({
      id: "2026-01",
      year: 2026,
      month: 1,
      order: 8,
      title: localized("頒獎典禮", "Scholarship Awards"),
      subtitle: localized("這回輪到學長姐拿起麥克風、在台上遞獎。", "Past recipients returned as emcees and helped present this year’s awards."),
      folder: localized("2026年1月頒獎典禮", "January 2026 — Award Ceremony"),
      date: "2026/1/17",
      showLocation: false,
      location: localized("2026.01.17 頒獎典禮", "2026.01.17 Award Ceremony"),
      handbookPage: 28,
      coverSrc: "assets/photos/jan-awards-event-02.jpg",
      coverAlt: localized("五區代表合影", "Representatives of all five chapters"),
      summary: localized(
        "以前參加頒獎典禮，我們坐在台下，等著聽自己的名字。今年有幾位學長姐換了位置，站上台當司儀、協助遞獎。\n\n這天也是我們第一次見到新一屆獎學生。典禮結束前，五區的旗子在台上一字排開，大家站在各自的分會旗後面，拍下第一張大合照。",
        "When we received our own scholarships, we sat in the audience waiting to hear our names. This year some of us were on stage reading names and handing out certificates.\n\nIt was our first meeting with the new scholars. All five chapters lined up behind their flags for a group portrait before the ceremony ended.",
      ),
      gallery: [
        galleryImage("assets/photos/jan-awards-event-01.jpg", "頒獎台上的分會旗", "Chapter flags on stage"),
        galleryImage("assets/photos/annual-2026-01-01.jpg", "獎學生上台合影", "Scholars on stage"),
        galleryImage("assets/photos/annual-2026-01-02.jpg", "捧著分會旗的獎學生", "Scholars holding their flags"),
        galleryImage("assets/photos/annual-2026-01-03.jpg", "基金會五十週年頒獎典禮", "The foundation’s 50th anniversary awards"),
        galleryImage("assets/photos/jan-awards-event-02.jpg", "五區代表合影", "Representatives of all five chapters"),
        galleryImage("assets/photos/jan-awards-event-03.jpg", "手持獎狀的獎學生", "Scholars with their certificates"),
        galleryImage("assets/photos/jan-awards-event-04.jpg", "台下等候", "Waiting in the audience"),
        galleryImage("assets/photos/jan-awards-event-05.jpg", "頒發獎狀", "Presenting a scholarship certificate"),
        galleryImage("assets/photos/jan-awards-event-06.jpg", "台上的司儀", "The emcee at the microphone"),
        galleryImage("assets/photos/jan-awards-event-07.jpg", "領獎後合照", "After receiving the awards"),
        galleryImage("assets/photos/jan-awards-event-08.jpg", "工作人員在台下聯繫", "Coordinating the ceremony"),
        galleryImage("assets/photos/jan-awards-event-09.jpg", "鏡頭旁的工作人員", "The team beside the photographer"),
        galleryImage("assets/photos/jan-awards-event-10.jpg", "觀眾席一景", "A view of the audience"),
      ],
      links: [
        createLocalizedLink("頒獎典禮完整相簿", "Full ceremony album", "https://drive.google.com/drive/folders/1Kle3PPCBJu9I4H-XeVltSkrMaHs-E3gs?usp=drive_link"),
      ],
    }),
    createPhotoEvent({
      id: "2026-02",
      year: 2026,
      month: 2,
      order: 9,
      title: localized("北區｜新北區聯合小迎新", "Taipei North and New Taipei Welcome Gathering"),
      subtitle: localized("一月在頒獎台上見過面，二月才有機會坐下來聊。", "After meeting at the awards ceremony, we had time to sit down and talk."),
      folder: localized("2026年2月小迎新", "February 2026 — Mini Welcome Event"),
      date: "2026/2/7",
      showLocation: false,
      location: localized("迎新活動", "Welcome event"),
      handbookPage: 29,
      coverSrc: "assets/photos/feb-welcome-group-photo.jpg",
      coverAlt: localized("雙北小迎新大合照", "The Taipei North and New Taipei welcome gathering"),
      summary: localized(
        "兩位共同主席敲鐘，小迎新開場了。學長姐介紹扶輪和獎學生聯誼會，新生輪流拿起麥克風，說說自己。\n\n接著大家分組玩破冰遊戲。有人站在前面比手勢，其他人圍成一圈。翻到這幾張照片，還能看到每個人胸前掛著的名牌。",
        "The two presidents rang the opening bell. Returning members introduced Rotary and the fellowship, then passed the microphone to the new scholars.\n\nWe split into small groups for games. In one photo a team is gathered around a player making hand gestures. Everyone is still wearing a name tag.",
      ),
      gallery: [
        galleryImage("assets/photos/feb-welcome-group-photo.jpg", "雙北小迎新大合照", "The Taipei North and New Taipei welcome gathering"),
        galleryImage("assets/photos/annual-2026-02-01.jpg", "小組裡的自我介紹", "Small-group introductions"),
        galleryImage("assets/photos/annual-2026-02-02.jpg", "破冰遊戲中的手勢", "Gestures during an icebreaker"),
        galleryImage("assets/photos/annual-2026-02-03.jpg", "兩位新生在台前", "Two new members at the front"),
        galleryImage("assets/photos/annual-2026-02-04.jpg", "坐在前排的獎學生與分會旗", "Scholars with the chapter flags"),
        galleryImage("assets/photos/annual-2026-02-05.jpg", "夥伴們在投影幕前合影", "A group photo by the screen"),
        galleryImage("assets/photos/feb-welcome-opening-photo-01.jpg", "兩位共同主席開場", "The two presidents open the gathering"),
        galleryImage("assets/photos/feb-welcome-bell-photo-01.jpg", "敲鐘開會", "Ringing the opening bell"),
        galleryImage("assets/photos/feb-welcome-sharing-photo-01.jpg", "把麥克風交給新生", "Passing the microphone to a new member"),
        galleryImage("assets/photos/feb-welcome-sharing-photo-02.jpg", "新生自我介紹", "Introducing a new scholar"),
        galleryImage("assets/photos/feb-welcome-icebreaker-photo-01.jpg", "輪到我們這一組", "Our team’s turn"),
        galleryImage("assets/photos/feb-welcome-icebreaker-photo-02.jpg", "圍成一圈玩遊戲", "A game in a circle"),
        galleryImage("assets/photos/feb-welcome-host-photo-02.jpg", "主持人帶大家分組", "The hosts lead a group activity"),
        galleryImage("assets/photos/feb-welcome-sharing-photo-03.jpg", "夥伴上台分享", "Speaking at the welcome gathering"),
        galleryImage("assets/photos/feb-welcome-group-handbook.jpg", "手冊裡的小迎新合照", "A welcome photo from the handbook"),
        galleryImage("assets/photos/feb-welcome-handbook-page.jpg", "交接手冊第 29 頁", "Handover handbook, page 29"),
      ],
    }),
    createPhotoEvent({
      id: "2026-03",
      year: 2026,
      month: 3,
      order: 10,
      title: localized("五區聯合大迎新", "Five-Chapter Welcome Camp"),
      subtitle: localized("白天聽講座，晚上逛夜市，隔天再組隊玩大地遊戲。", "A night market outing and a morning of team games brought the five chapters together."),
      folder: localized("2026年3月大迎新", "March 2026 — Five-District Welcome Camp"),
      date: "2026/3/7-8",
      showLocation: false,
      location: localized("迎新活動", "Welcome event"),
      handbookPage: 30,
      coverSrc: "assets/photos/march-welcome-group-photo-web.jpg",
      coverAlt: localized("五區新生在階梯上合照", "New scholars on the steps"),
      summary: localized(
        "三月的大迎新由五區幹部一起籌辦。第一天上午有講座，下午分組破冰，晚上大家相約去逛夜市。到了第二天，剛認識的隊友已經能一起商量大地遊戲要怎麼過關。\n\n最後拍大合照，五區的新生和幹部站滿了整座階梯。",
        "Officers from all five chapters planned the weekend together. Saturday began with talks, followed by small-group games and an evening at the night market. By Sunday morning, teammates who had just met were working out how to tackle the outdoor challenges.\n\nFor the group photo, it took the whole flight of steps to fit everyone in.",
      ),
      gallery: [
        galleryImage("assets/photos/march-welcome-group-photo-web.jpg", "五區新生在階梯上合照", "New scholars on the steps"),
        galleryImage("assets/photos/annual-2026-03-01.jpg", "階梯前排的五區旗幟", "Five chapter flags in the front row"),
        galleryImage("assets/photos/march-welcome-handbook-cover.jpg", "大迎新合照近景", "A closer look at the group"),
        galleryImage("assets/photos/march-welcome-handbook-page-web.jpg", "交接手冊第 30 頁", "Handover handbook, page 30"),
      ],
    }),
    createPhotoEvent({
      id: "2026-04",
      year: 2026,
      month: 4,
      order: 11,
      title: localized("淨灘公益沙排例會", "Beach Cleanup and Volleyball"),
      subtitle: localized("在白宮行館外的沙灘撿完垃圾，原地開打沙排。", "Once we’d cleared the beach, we stayed for a game of volleyball."),
      folder: localized("2026年4月淨灘例會", "April 2026 — Beach Cleanup Meeting"),
      date: "2026/4/11",
      location: localized("白宮行館", "White House Resort"),
      handbookPage: 31,
      coverSrc: "assets/photos/april-beach-group-photo.jpg",
      coverAlt: localized("白宮行館前的沙灘合照", "On the beach at White House Resort"),
      summary: localized(
        "照片裡，大家一手拿夾子，一手撐開垃圾袋，沿著白宮行館前的沙灘慢慢找。遇上小碎片，幾個人乾脆蹲在沙地上一起撿。拍合照時，撿回來的垃圾已經裝了好幾袋，就排在兩面分會旗前面。\n\n收好夾子，換排球上場。打完球，我們才去泡溫泉。",
        "We walked the sand in front of White House Resort with litter tongs and bags. A few of us crouched down together to collect the smaller pieces. In the group photo, you can see the full bags lined up in front of both chapter flags.\n\nWe put the tongs away, played volleyball on the same stretch of beach and finished the day in the hot springs.",
      ),
      gallery: [
        galleryImage("assets/photos/april-beach-group-photo.jpg", "白宮行館前的沙灘合照", "On the beach at White House Resort"),
        galleryImage("assets/photos/annual-2026-04-01.jpg", "兩區夥伴在海邊集合", "Both chapters on the shore"),
        galleryImage("assets/photos/annual-2026-04-02.jpg", "淨灘當天的分會旗", "Chapter flags at the cleanup"),
        galleryImage("assets/photos/annual-2026-04-03.jpg", "一起向鏡頭揮手", "Waving to the camera"),
        galleryImage("assets/photos/annual-2026-04-04.jpg", "淨灘大合照", "The cleanup team"),
        galleryImage("assets/photos/annual-2026-04-05.jpg", "沿著海岸找垃圾", "Looking for litter along the shore"),
        galleryImage("assets/photos/annual-2026-04-06.jpg", "夾子和垃圾袋分頭拿", "Sharing the tongs and bags"),
        galleryImage("assets/photos/annual-2026-04-07.jpg", "蹲下來撿沙裡的碎片", "Picking small pieces out of the sand"),
        galleryImage("assets/photos/annual-2026-04-08.jpg", "海岸邊的三人小組", "A team of three by the water"),
        galleryImage("assets/photos/annual-2026-04-09.jpg", "海邊的三人合照", "Three friends on the beach"),
        galleryImage("assets/photos/april-beach-cleanup-photo-01.jpg", "兩人一組撿拾垃圾", "Collecting litter in pairs"),
        galleryImage("assets/photos/april-beach-cleanup-photo-02.jpg", "淨灘後留影", "After the cleanup"),
        galleryImage("assets/photos/april-beach-cleanup-photo-03.jpg", "提著垃圾袋合照", "Showing what the team collected"),
        galleryImage("assets/photos/april-beach-handbook-page.jpg", "交接手冊第 31 頁", "Handover handbook, page 31"),
      ],
    }),
    createPhotoEvent({
      id: "2026-05",
      year: 2026,
      month: 5,
      order: 12,
      title: localized("直播產業職業例會", "Working in Livestreaming"),
      subtitle: localized("第一次開播前要練什麼？沐飛談直播主和經紀人的工作。", "Mu-Fei talked about both sides of the job, as a livestream host and as a manager."),
      folder: localized("2026年5月直播產業職業例會", "May 2026 — Livestream Industry Meeting"),
      date: "2026/5/31",
      location: localized("集思台大會議中心拉斐爾廳", "Raphael Hall, GIS NTU Convention Center"),
      handbookPage: 32,
      coverSrc: "assets/photos/may-live-event-01.jpg",
      coverAlt: localized("分會旗後的雙北夥伴", "Both chapters behind their flags"),
      summary: localized(
        "「Z 世代，我該碰自媒體或直播嗎？」這是五月職業例會的講題。\n\n沐飛以前當直播主，現在做經紀人。他談起第一次開播前要做哪些練習，也說明經紀人怎麼帶新人、怎麼找適合自己的內容。散會後，幾位同學還留在教室裡和他聊天。",
        "Should I start a channel or try livestreaming? That was the question behind our May talk at National Taiwan University.\n\nMu-Fei used to host livestreams and now manages creators. He described what a new host practises before going live and how a manager helps someone find a subject that suits them. A few people stayed on after the talk, still chatting over drinks.",
      ),
      activityBlocks: [
        {
          date: localized("講師", "Speaker"),
          title: localized("沐飛", "Mu-Fei"),
          summary: localized("這場講座由北區和新北區合辦。經紀人沐飛跟大家聊新人訓練，也留了時間回答同學的問題。", "Both chapters hosted the talk. Mu-Fei described how he trains new hosts and took questions from the audience."),
          details: localizedList(
            ["時間｜5 月 31 日（日）13:00–17:00","Sunday, May 31, 1–5 p.m."],
            ["場地｜集思台大會議中心拉斐爾廳","Raphael Hall, GIS NTU Convention Center"],
            ["交通｜捷運公館站步行約三分鐘","Three minutes on foot from Gongguan MRT Station"],
            ["當天備有紅茶和咖啡，主辦單位請大家自備環保杯，入場前先用餐。","The organisers provided tea and coffee and asked everyone to bring a reusable cup and eat before entering the venue."],
          ),
          imageSrc: "assets/photos/may-live-speaker.jpg",
          imageAlt: localized("講師沐飛", "Mu-Fei"),
        },
      ],
      gallery: [
        galleryImage("assets/photos/may-live-poster-2026.jpg", "沐飛的直播講座海報", "Mu-Fei’s talk poster"),
        galleryImage("assets/photos/annual-2026-05-01.jpg", "講座結束後的大合照", "The group after the talk"),
        galleryImage("assets/photos/annual-2026-05-02.jpg", "主持人開場", "Opening remarks"),
        galleryImage("assets/photos/annual-2026-05-03.jpg", "沐飛談直播工作", "Mu-Fei on hosting livestreams"),
        galleryImage("assets/photos/annual-2026-05-04.jpg", "台下聽講的視角", "A view from the audience"),
        galleryImage("assets/photos/annual-2026-05-05.jpg", "致贈講師感謝狀", "Presenting the speaker’s certificate"),
        galleryImage("assets/photos/annual-2026-05-06.jpg", "會後留下來聊直播", "Continuing the discussion after the talk"),
        galleryImage("assets/photos/may-live-event-11.jpg", "沐飛與感謝狀合影", "Mu-Fei with his certificate"),
        galleryImage("assets/photos/may-live-event-01.jpg", "分會旗後的雙北夥伴", "Both chapters behind their flags"),
        galleryImage("assets/photos/may-live-event-02.jpg", "兩位主持人", "The two hosts"),
        galleryImage("assets/photos/may-live-event-03.jpg", "主席桌前的分會旗", "The flags at the presidents’ table"),
        galleryImage("assets/photos/may-live-event-04.jpg", "講座會場", "Inside the lecture room"),
        galleryImage("assets/photos/may-live-event-05.jpg", "沐飛講解投影片", "Mu-Fei explains a slide"),
        galleryImage("assets/photos/may-live-event-06.jpg", "講台前的沐飛", "Mu-Fei at the front of the room"),
        galleryImage("assets/photos/may-live-event-07.jpg", "台下提問", "A question from the audience"),
        galleryImage("assets/photos/may-live-event-08.jpg", "在講座主題投影片前合照", "A photo by the title slide"),
        galleryImage("assets/photos/may-live-event-09.jpg", "與沐飛合影", "With Mu-Fei"),
        galleryImage("assets/photos/may-live-event-10.jpg", "講座後的交談", "Talking after the session"),
      ],
      links: [
        createLocalizedLink("場地地圖", "Venue map", "https://maps.app.goo.gl/hCnKvhhrh1BdjsVJ8"),
        createLocalizedLink("當年報名表", "Original registration form", "https://forms.gle/DemkF6KWZcL5ELYV8"),
        createLocalizedLink("活動聯絡群組（LINE）", "Event LINE group", "https://line.me/ti/g/GGejuhT_UW"),
      ],
    }),
    createPhotoEvent({
      id: "2026-06",
      year: 2026,
      month: 6,
      order: 13,
      title: localized("雙北交接典禮", "Joint Handover Ceremony"),
      subtitle: localized("婉華和詠文向兩區幹部道謝，將會務交給下一屆。", "Hannah and Victoria rang the bell together and thanked both chapters."),
      folder: localized("2026年6月雙北交接典禮", "June 2026 — Taipei & New Taipei Handover Ceremony"),
      date: "2026/6/27",
      showLocation: false,
      location: localized("雙北交接典禮", "Taipei & New Taipei handover ceremony"),
      handbookPage: 5,
      coverSrc: "assets/photos/june-2026-handover-group-photo.jpg",
      coverAlt: localized("雙北交接典禮大合照", "The joint handover ceremony"),
      summary: localized(
        "去年六月交接完，我們就往九份出發。今年六月，婉華和詠文再一次站在主席桌前，先向大家報告這一年做了哪些事，再把會務交給下一屆。\n\n這一年辦了十五場活動。翻到送餐那一頁，先看到的是擺滿整張桌子的便當。再往前翻，是信義威秀前舉著捐血牌子的夥伴。回想起來，活動常常還沒到報到時間，就已經有人去市場買菜、有人到現場幫忙了。\n\n謝謝兩區的幹部和獎學生。也謝謝董事長、PP Bob、PP Jasmine，還有一路照顧我們的扶輪前輩。\n\n以前領獎時，學長姐在台上迎接我們。今年一月，我們也站上台，迎接下一屆獎學生。說到「讓愛循環」，我們想到的就是那一天。",
        "Last June we headed straight to Jiufen after the ceremony. This June, Hannah and Victoria were back at the presidents’ table to report on the year and hand over to their successors.\n\nWe held fifteen events. In the handbook, one photo shows a table covered in meal boxes. Turn back a page and you’ll see our friends holding signs outside the cinema at the blood drive. Both photos remind us how early the work began. Long before check-in, someone was already at the market or helping set up.\n\nThank you to the officers and scholars of both chapters, to the chair, PP Bob and PP Jasmine, and to the Rotary mentors who looked after us.\n\nWhen we received our scholarships, older students were on stage to welcome us. In January we stood in their place. That day is what comes to mind when we hear the words “Let Love Continue.”",
      ),
      gallery: [
        galleryImage("assets/photos/june-2026-handover-group-photo.jpg", "雙北交接典禮大合照", "The joint handover ceremony"),
        galleryImage("assets/photos/annual-2026-06-01.jpg", "主席桌前的兩面旗", "Both flags at the presidents’ table"),
        galleryImage("assets/photos/annual-2026-06-02.jpg", "兩區獎學生與來賓", "Scholars and guests from both chapters"),
        galleryImage("assets/photos/annual-2026-06-03.jpg", "全場一起比讚", "Thumbs up from the whole room"),
        galleryImage("assets/photos/annual-2026-06-04.jpg", "詠文在交接典禮上致詞", "Victoria addresses the gathering"),
        galleryImage("assets/photos/annual-2026-06-05.jpg", "兩位會長一起敲鐘", "The presidents ring the bell together"),
        galleryImage("assets/photos/annual-2026-06-06.jpg", "會場樓梯旁留影", "A portrait on the staircase"),
        galleryImage("assets/photos/june-2026-handover-speech.jpg", "共同主席致詞", "Remarks from the presidents’ table"),
        galleryImage("assets/photos/june-2026-handover-portrait.jpg", "典禮當天的側影", "A profile on the day of the handover"),
      ],
    }),
  ];

  function buildArchiveData(language = DEFAULT_LANGUAGE) {
    const safeLanguage = SUPPORTED_LANGUAGES.includes(language) ? language : DEFAULT_LANGUAGE;
    const orderedEvents = activityEvents
      .map((event) => normalizeEvent(event, safeLanguage))
      .sort((leftEvent, rightEvent) => leftEvent.order - rightEvent.order);
    const eventById = new Map(orderedEvents.map((event) => [event.id, event]));
    const monthKeys = [...new Set(orderedEvents.map((event) => `${event.year}-${padNumber(event.month)}`))];
    const photoMonthKeys = new Set(
      orderedEvents
        .filter((event) => event.visualMode === "photo")
        .map((event) => `${event.year}-${padNumber(event.month)}`),
    );

    const filters = FILTER_DEFINITIONS.map((filter) => ({
      id: filter.id,
      label: resolveLocalizedValue(filter.label, safeLanguage),
      apply:
        filter.id === "all"
          ? (items) => items
          : (items) => items.filter((item) => item.categories.includes(filter.id)),
    }));

    const filterById = new Map(filters.map((filter) => [filter.id, filter]));
    const stats = {
      total: monthKeys.length,
      startLabel: orderedEvents[0]?.label || "",
      endLabel: orderedEvents[orderedEvents.length - 1]?.label || "",
      realPhotoMonths: photoMonthKeys.size,
    };

    return {
      orderedEvents,
      eventById,
      filters,
      filterById,
      stats,
    };
  }

  const archiveCache = new Map();

  function getArchiveData(language = DEFAULT_LANGUAGE) {
    const safeLanguage = SUPPORTED_LANGUAGES.includes(language) ? language : DEFAULT_LANGUAGE;

    if (!archiveCache.has(safeLanguage)) {
      archiveCache.set(safeLanguage, buildArchiveData(safeLanguage));
    }

    return archiveCache.get(safeLanguage);
  }

  window.ACTIVITY_ARCHIVE_DATA = {
    defaultLanguage: DEFAULT_LANGUAGE,
    languages: [...SUPPORTED_LANGUAGES],
    getArchiveData,
  };
})();
