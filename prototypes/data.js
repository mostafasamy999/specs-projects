/* ==========================================================================
   Sahih Azkar Prototype — Authentic Domain Data
   Matches Spec 001 (Master Ziker Catalog + Index Partitioning),
   Spec 002 (Books -> Optional Volumes -> Sessions -> Audio/Video),
   and Quran verses for NewPartQuranScreen Moshaf display.
   ========================================================================== */

window.SAHIH_DATA = (() => {
  const BISMILLAH = 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ';

  // Mimics package:quran behavior where Ayah 1 includes Basmala (except Surah 1 & 9)
  // so NewPartQuranScreen strips it and renders _BismillahHeader cleanly!
  const QURAN_DB = {
    1: {
      nameAr: 'الفاتحة',
      verses: {
        1: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
        2: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ',
        3: 'الرَّحْمَٰنِ الرَّحِيمِ',
        4: 'مَالِكِ يَوْمِ الدِّينِ',
        5: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ',
        6: 'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ',
        7: 'صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ'
      }
    },
    2: {
      nameAr: 'البقرة',
      verses: {
        255: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ',
        285: 'آمَنَ الرَّسُولُ بِمَا أُنزِلَ إِلَيْهِ مِن رَّبِّهِ وَالْمُؤْمِنُونَ ۚ كُلٌّ آمَنَ بِاللَّهِ وَمَلَائِكَتِهِ وَكُتُبِهِ وَرُسُلِهِ لَا نُفَرِّقُ بَيْنَ أَحَدٍ مِّن رُّسُلِهِ ۚ وَقَالُوا سَمِعْنَا وَأَطَعْنَا ۖ غُفْرَانَكَ رَبَّنَا وَإِلَيْكَ الْمَصِيرُ',
        286: 'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا ۚ لَهَا مَا كَسَبَتْ وَعَلَيْهَا مَا اكْتَسَبَتْ ۗ رَبَّنَا لَا تُؤَاخِذْنَا إِن نَّسِينَا أَوْ أَخْطَأْنَا ۚ رَبَّنَا وَلَا تَحْمِلْ عَلَيْنَا إِصْرًا كَمَا حَمَلْتَهُ عَلَى الَّذِينَ مِن قَبْلِنَا ۚ رَبَّنَا وَلَا تُحَمِّلْنَا مَا لَا طَاقَةَ لَنَا بِهِ ۖ وَاعْفُ عَنَّا وَاغْفِرْ لَنَا وَارْحَمْنَا ۚ أَنتَ مَوْلَانَا فَانصُرْنَا عَلَى الْقَوْمِ الْكَافِرِينَ'
      }
    },
    3: {
      nameAr: 'آل عمران',
      verses: {
        133: 'وَسَارِعُوا إِلَىٰ مَغْفِرَةٍ مِّن رَّبِّكُمْ وَجَنَّةٍ عَرْضُهَا السَّمَاوَاتُ وَالْأَرْضُ أُعِدَّتْ لِلْمُتَّقِينَ',
        134: 'الَّذِينَ يُنفِقُونَ فِي السَّرَّاءِ وَالضَّرَّاءِ وَالْكَاظِمِينَ الْغَيْظَ وَالْعَافِينَ عَنِ النَّاسِ ۗ وَاللَّهُ يُحِبُّ الْمُحْسِنِينَ'
      }
    },
    87: {
      nameAr: 'الأعلى',
      verses: {
        1: `${BISMILLAH} سَبِّحِ اسْمَ رَبِّكَ الْأَعْلَى`,
        2: 'الَّذِي خَلَقَ فَسَوَّىٰ',
        3: 'وَالَّذِي قَدَّرَ فَهَدَىٰ',
        4: 'وَالَّذِي أَخْرَجَ الْمَرْعَىٰ',
        5: 'فَجَعَلَهُ غُثَاءً أَحْوَىٰ'
      }
    },
    109: {
      nameAr: 'الكافرون',
      verses: {
        1: `${BISMILLAH} قُلْ يَا أَيُّهَا الْكَافِرُونَ`,
        2: 'لَا أَعْبُدُ مَا تَعْبُدُونَ',
        3: 'وَلَا أَنتُمْ عَابِدُونَ مَا أَعْبُدُ',
        4: 'وَلَا أَنَا عَابِدٌ مَّا عَبَدتُّمْ',
        5: 'وَلَا أَنتُمْ عَابِدُونَ مَا أَعْبُدُ',
        6: 'لَكُمْ دِينُكُمْ وَلِيَ دِينِ'
      }
    },
    112: {
      nameAr: 'الإخلاص',
      verses: {
        1: `${BISMILLAH} قُلْ هُوَ اللَّهُ أَحَدٌ`,
        2: 'اللَّهُ الصَّمَدُ',
        3: 'لَمْ يَلِدْ وَلَمْ يُولَدْ',
        4: 'وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ'
      }
    },
    113: {
      nameAr: 'الفلق',
      verses: {
        1: `${BISMILLAH} قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ`,
        2: 'مِن شَرِّ مَا خَلَقَ',
        3: 'وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ',
        4: 'وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ',
        5: 'وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ'
      }
    },
    114: {
      nameAr: 'الناس',
      verses: {
        1: `${BISMILLAH} قُلْ أَعُوذُ بِرَبِّ النَّاسِ`,
        2: 'مَلِكِ النَّاسِ',
        3: 'إِلَٰهِ النَّاسِ',
        4: 'مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ',
        5: 'الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ',
        6: 'مِنَ الْجِنَّةِ وَالنَّاسِ'
      }
    }
  };

  // Master Ziker Catalog (replicates ZikerLocalDataSourceImpl._getZikerList)
  // Notice how travel azkar (36, 38, 65) exist ONCE in the master list and are partitioned by index!
  const MASTER_ZIKERS = [
    {
      id: 1,
      name: 'أذكار الصباح (1)',
      isEmportant: false,
      hasCounter: true,
      arr: [
        {
          id: 101,
          hasTitle: true,
          matn: 'قراءة آية الكرسي عند الصباح\nقراءة آية الكرسي (1): من قالها حين يصبح أُجير من الجن حتى يمسي، ومن قالها حين يمسي أُجير منهم حتى يصبح (2).',
          isnad: '(1) سورة البقرة: آية 255.\n(2) أخرجه النسائي في السنن الكبرى (9926) والحاكم (2064) وصححه الألباني في صحيح الترغيب (658).',
          no_repeat: 1,
          quranReferences: [{ surahNumber: 2, startAyah: 255, endAyah: 255 }]
        },
        {
          id: 102,
          hasTitle: true,
          matn: 'قراءة المعوذات والإخلاص\nقراءة سورة الإخلاص والفلق والناس ثلاث مرات حين يصبح وحين يمسي تكفيه من كل شيء (1).',
          isnad: '(1) أخرجه أبو داود (5082) والترمذي (3575) وقال: حسن صحيح غريب.',
          no_repeat: 3,
          quranReferences: [
            { surahNumber: 112, startAyah: 1, endAyah: 4 },
            { surahNumber: 113, startAyah: 1, endAyah: 5 },
            { surahNumber: 114, startAyah: 1, endAyah: 6 }
          ]
        },
        {
          id: 103,
          hasTitle: true,
          matn: 'سيد الاستغفار\n«اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ» (1).',
          isnad: '(1) أخرجه البخاري (6306) من حديث شداد بن أوس رضي الله عنه. من قالها من النهار موقناً بها فمات من يومه قبل أن يمسي فهو من أهل الجنة.',
          no_repeat: 1,
          quranReferences: null
        }
      ]
    },
    {
      id: 2,
      name: 'أذكار المساء',
      isEmportant: false,
      hasCounter: true,
      arr: [
        {
          id: 201,
          hasTitle: false,
          matn: '«أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ» (1).',
          isnad: '(1) أخرجه مسلم (2723) من حديث عبد الله بن مسعود رضي الله عنه.',
          no_repeat: 1,
          quranReferences: null
        },
        {
          id: 202,
          hasTitle: false,
          matn: '«بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ» (1).',
          isnad: '(1) أخرجه أبو داود (5088) والترمذي (3388) وصححه الألباني. ثلاث مرات.',
          no_repeat: 3,
          quranReferences: null
        }
      ]
    },
    {
      id: 3,
      name: 'أذكار النوم',
      isEmportant: false,
      hasCounter: true,
      arr: [
        {
          id: 301,
          hasTitle: true,
          matn: 'خواتيم سورة البقرة\nمن قرأ بالآيتين من آخر سورة البقرة في ليلة كفتاه (1).',
          isnad: '(1) متفق عليه: البخاري (5009) ومسلم (807).',
          no_repeat: 1,
          quranReferences: [{ surahNumber: 2, startAyah: 285, endAyah: 286 }]
        },
        {
          id: 302,
          hasTitle: false,
          matn: '«سُبْحَانَ اللَّهِ» ثلاثاً وثلاثين، و«الْحَمْدُ لِلَّهِ» ثلاثاً وثلاثين، و«اللَّهُ أَكْبَرُ» أربعاً وثلاثين (1).',
          isnad: '(1) متفق عليه: البخاري (3705) ومسلم (2727) من حديث علي رضي الله عنه.',
          no_repeat: 33,
          quranReferences: null
        }
      ]
    },
    {
      id: 6,
      name: 'من جوامع الدعاء من الصحيحين',
      isEmportant: false,
      hasCounter: false, // Reader mode without counter (Spec 001 §2.2)
      arr: [
        {
          id: 601,
          hasTitle: true,
          matn: 'دعاء خيري الدنيا والآخرة\n«اللَّهُمَّ رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ» (1).',
          isnad: '(1) متفق عليه: البخاري (4522) ومسلم (2690) من حديث أنس رضي الله عنه. (وضع القراءة بدون عداد).',
          no_repeat: 1,
          quranReferences: null
        }
      ]
    },
    // Salawat Readings (Type 2 — IDs 25..35, all hasCounter: false)
    {
      id: 25,
      name: 'القراءة في صلاة الجمعة والعيدين',
      isEmportant: false,
      hasCounter: false,
      arr: [
        {
          id: 2501,
          hasTitle: true,
          matn: 'قراءة سورة الأعلى والغاشية\nكان رسول الله ﷺ يقرأ في العيدين وفي الجمعة بـ ﴿سَبِّحِ اسْمَ رَبِّكَ الْأَعْلَى﴾ و﴿هَلْ أَتَاكَ حَدِيثُ الْغَاشِيَةِ﴾ (1).',
          isnad: '(1) أخرجه مسلم (878) من حديث النعمان بن بشير رضي الله عنهما.',
          no_repeat: 1,
          quranReferences: [{ surahNumber: 87, startAyah: 1, endAyah: 5 }]
        }
      ]
    },
    {
      id: 28,
      name: 'القراءة في صلاة الوتر',
      isEmportant: false,
      hasCounter: false,
      arr: [
        {
          id: 2801,
          hasTitle: true,
          matn: 'الوتر بثلاث ركعات\nكان رسول الله ﷺ يوتر بـ ﴿سَبِّحِ اسْمَ رَبِّكَ الْأَعْلَى﴾ و﴿قُلْ يَا أَيُّهَا الْكَافِرُونَ﴾ و﴿قُلْ هُوَ اللَّهُ أَحَدٌ﴾ (1).',
          isnad: '(1) أخرجه النسائي (1702) وابن ماجه (1171) وصححه الألباني.',
          no_repeat: 1,
          quranReferences: [
            { surahNumber: 87, startAyah: 1, endAyah: 5 },
            { surahNumber: 109, startAyah: 1, endAyah: 6 },
            { surahNumber: 112, startAyah: 1, endAyah: 4 }
          ]
        }
      ]
    },
    // Shared Travel Azkar (IDs 36, 38, 65 -> shared across Daily Azkar, Omra, and Hajj!)
    {
      id: 36,
      name: 'دعاء السفر (1)',
      isEmportant: false,
      hasCounter: true,
      sharedTravel: true,
      arr: [
        {
          id: 3601,
          hasTitle: false,
          matn: '«اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ، سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَى رَبِّنَا لَمُنْقَلِبُونَ، اللَّهُمَّ إِنَّا نَسْأَلُكَ فِي سَفَرِنَا هَذَا الْبِرَّ وَالتَّقْوَى، وَمِنَ الْعَمَلِ مَا تَرْضَى» (1).',
          isnad: '(1) أخرجه مسلم (1342) من حديث ابن عمر رضي الله عنهما. (ذكر مشترك بين الأذكار اليومية والحج والعمرة بدون تكرار).',
          no_repeat: 1,
          quranReferences: null
        }
      ]
    },
    {
      id: 38,
      name: 'التكبير والتسبيح في سير السفر',
      isEmportant: false,
      hasCounter: true,
      sharedTravel: true,
      arr: [
        {
          id: 3801,
          hasTitle: false,
          matn: 'عن جابر رضي الله عنه قال: «كُنَّا إِذَا صَعِدْنَا كَبَّرْنَا، وَإِذَا نَزَلْنَا سَبَّحْنَا» (1).',
          isnad: '(1) أخرجه البخاري (2993).',
          no_repeat: 3,
          quranReferences: null
        }
      ]
    },
    // Hajj & Omra specific rites
    {
      id: 47,
      name: 'يوم التروية — اليوم الثامن من ذي الحجة',
      isEmportant: true, // Highlighted in Forest Green (AppColors.drawerBg5)
      hasCounter: true,
      arr: [
        {
          id: 4701,
          hasTitle: true,
          matn: 'الإحرام بالحج والتوجه إلى منى\nيُحرم المتمتع بالحج ضحى اليوم الثامن من ذي الحجة، ويقول: «لَبَّيْكَ اللَّهُمَّ حَجّاً»، ويصلي بمنى الظهر والعصر والمغرب والعشاء والفجر قصراً بلا جمع (1).',
          isnad: '(1) أخرجه مسلم (1218) في حديث جابر الطويل في صفة حجة النبي ﷺ.',
          no_repeat: 1,
          quranReferences: null
        }
      ]
    },
    {
      id: 48,
      name: 'التلبية عند الإحرام بالعمرة',
      isEmportant: false,
      hasCounter: true,
      arr: [
        {
          id: 4801,
          hasTitle: false,
          matn: '«لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ، لَبَّيْكَ لَا شَرِيكَ لَكَ لَبَّيْكَ، إِنَّ الْحَمْدَ وَالنِّعْمَةَ لَكَ وَالْمُلْكَ، لَا شَرِيكَ لَكَ» (1).',
          isnad: '(1) متفق عليه: البخاري (1549) ومسلم (1184).',
          no_repeat: 3,
          quranReferences: null
        }
      ]
    },
    {
      id: 50,
      name: 'الذكر بين الركن اليماني والحجر الأسود في الطواف',
      isEmportant: false,
      hasCounter: true,
      arr: [
        {
          id: 5001,
          hasTitle: false,
          matn: '«رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ» (1).',
          isnad: '(1) أخرجه أبو داود (1892) وحسنه الألباني.',
          no_repeat: 7,
          quranReferences: null
        }
      ]
    },
    {
      id: 55,
      name: 'الذكر على الصفا والمروة في السعي',
      isEmportant: false,
      hasCounter: true,
      arr: [
        {
          id: 5501,
          hasTitle: false,
          matn: '«لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ، أَنْجَزَ وَعْدَهُ، وَنَصَرَ عَبْدَهُ، وَهَزَمَ الْأَحْزَابَ وَحْدَهُ» (1).',
          isnad: '(1) أخرجه مسلم (1218). يقول ذلك ثلاث مرات ويدعو بين ذلك.',
          no_repeat: 3,
          quranReferences: null
        }
      ]
    },
    {
      id: 61,
      name: 'يوم عرفة — الركن الأعظم (٩ ذو الحجة)',
      isEmportant: true,
      hasCounter: true,
      arr: [
        {
          id: 6101,
          hasTitle: true,
          matn: 'خير الدعاء دعاء يوم عرفة\n«خَيْرُ الدُّعَاءِ دُعَاءُ يَوْمِ عَرَفَةَ، وَخَيْرُ مَا قُلْتُ أَنَا وَالنَّبِيُّونَ مِنْ قَبْلِي: لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ» (1).',
          isnad: '(1) أخرجه الترمذي (3585) وحسنه الألباني في صحيح الترمذي.',
          no_repeat: 100,
          quranReferences: null
        }
      ]
    },
    {
      id: 64,
      name: 'يوم النحر — رمي جمرة العقبة (١٠ ذو الحجة)',
      isEmportant: true,
      hasCounter: true,
      arr: [
        {
          id: 6401,
          hasTitle: false,
          matn: 'يرمي جمرة العقبة بسبع حصيات يُكبِّر مع كل حصاة: «اللَّهُ أَكْبَرُ» ويقطع التلبية عند أول حصاة (1).',
          isnad: '(1) متفق عليه: البخاري (1748) ومسلم (1296).',
          no_repeat: 7,
          quranReferences: null
        }
      ]
    },
    {
      id: 65,
      name: 'دعاء الرجوع من السفر',
      isEmportant: false,
      hasCounter: true,
      sharedTravel: true,
      arr: [
        {
          id: 6501,
          hasTitle: false,
          matn: '«آيِبُونَ تَائِبُونَ عَابِدُونَ لِرَبِّنَا حَامِدُونَ» (1).',
          isnad: '(1) متفق عليه: البخاري (1797) ومسلم (1344).',
          no_repeat: 1,
          quranReferences: null
        }
      ]
    }
  ];

  // Index partitioning exactly mirroring current-state.md §3.2
  const MODULE_PARTITIONS = {
    1: { title: 'الأذكار اليومية', ids: [1, 2, 3, 6, 36, 38, 65] },
    2: { title: 'القراءة في الصلوات', ids: [25, 28] },
    3: { title: 'دليل الحج', ids: [47, 36, 38, 48, 50, 55, 61, 64, 65] },
    4: { title: 'دليل العمرة', ids: [36, 38, 48, 50, 55, 65] }
  };

  // Authentic Books Catalog (Spec 002 — Sheikh Dr. Waleed bin Ameen Al-Rifaee)
  // Demonstrates BOTH Books WITH Volumes (مجلدات) AND Books WITHOUT Volumes (direct sessions)
  const BOOKS_CATALOG = [
    {
      id: 'b-arbaoon-series',
      title: 'سلسلة الأربعون في مناقب الخلفاء الراشدين',
      subtitle: 'مجموعة مجلدات في السيرة والمناقب الصحيحة',
      authorName: 'الشيخ د. وليد بن أمين الرفاعي',
      coverGradient: 'linear-gradient(145deg, #004D40, #00897B)',
      description: 'سلسلة علمية مؤصلة تضم مجلدات مستقلة في مناقب الخلفاء الراشدين مع شرح صوتي ومرئي.',
      pdfDownloadUrl: 'https://t.me/Waleed_Alrafaee/111',
      volumes: [
        {
          id: 'vol-siddiqiah',
          bookId: 'b-arbaoon-series',
          order: 1,
          title: 'المجلد الأول: الأربعون الصديقية في مناقب أبي بكر الصديق',
          sessions: [
            {
              id: 'sess-siddiq-1',
              bookId: 'b-arbaoon-series',
              volumeId: 'vol-siddiqiah',
              order: 1,
              title: 'المجلس الأول: مقدمة في فضل الصحابة ومكانة أبي بكر الصديق',
              durationSeconds: 1845,
              audioUrl: 'https://media.sahihazkar.org/books/arbaoon/vol1/session01.mp3',
              videoUrl: 'https://media.sahihazkar.org/books/arbaoon/vol1/session01.m3u8',
              summaryOrContent: 'الحديث الأول: عن أبي سعيد الخدري رضي الله عنه قال: خطب رسول الله ﷺ الناس وقال: «إنَّ اللَّهَ خَيَّرَ عَبْداً بَيْنَ الدُّنْيَا وَبَيْنَ مَا عِنْدَهُ، فَاخْتَارَ ذَلِكَ الْعَبْدُ مَا عِنْدَ اللَّهِ» فبكى أبو بكر الصديق رضي الله عنه (1).\nوفي هذا المجلس بيانُ عظيمِ فقهِ الصديق وسبقه في الإيمان والنصرة (2).',
              footnotes: '(1) أخرجه البخاري (3654) ومسلم (2382).\n(2) يُراجع شرح الحديث في كتاب الأربعون الصديقية، ص 14.',
              quranReferences: null
            },
            {
              id: 'sess-siddiq-2',
              bookId: 'b-arbaoon-series',
              volumeId: 'vol-siddiqiah',
              order: 2,
              title: 'المجلس الثاني: موقف الصديق في الهجرة والغار',
              durationSeconds: 2130,
              audioUrl: 'https://media.sahihazkar.org/books/arbaoon/vol1/session02.mp3',
              videoUrl: null,
              summaryOrContent: 'بيان ثبات أبي بكر الصديق رضي الله عنه مع النبي ﷺ في غار ثور وقوله ﷺ: «مَا ظَنُّكَ يَا أَبَا بَكْرٍ بِاثْنَيْنِ اللَّهُ ثَالِثُهُمَا» (1).',
              footnotes: '(1) متفق عليه: البخاري (3653) ومسلم (2381).',
              quranReferences: null
            }
          ]
        },
        {
          id: 'vol-omariah',
          bookId: 'b-arbaoon-series',
          order: 2,
          title: 'المجلد الثاني: الأربعون العمرية في مناقب عمر بن الخطاب',
          sessions: [
            {
              id: 'sess-omar-1',
              bookId: 'b-arbaoon-series',
              volumeId: 'vol-omariah',
              order: 1,
              title: 'المجلس الأول: إسلام عمر بن الخطاب وعزّ المسلمين به',
              durationSeconds: 1620,
              audioUrl: 'https://media.sahihazkar.org/books/arbaoon/vol2/session01.mp3',
              videoUrl: 'https://media.sahihazkar.org/books/arbaoon/vol2/session01.mp4',
              summaryOrContent: 'عن عبد الله بن مسعود رضي الله عنه قال: «مَا زِلْنَا أَعِزَّةً مُنْذُ أَسْلَمَ عُمَرُ» (1).',
              footnotes: '(1) أخرجه البخاري (3684).',
              quranReferences: null
            }
          ]
        },
        {
          id: 'vol-othmaniah',
          bookId: 'b-arbaoon-series',
          order: 3,
          title: 'المجلد الثالث: الأربعون العثمانية في مناقب عثمان بن عفان',
          sessions: [
            {
              id: 'sess-othman-1',
              bookId: 'b-arbaoon-series',
              volumeId: 'vol-othmaniah',
              order: 1,
              title: 'المجلس الأول: حياء عثمان بن عفان وتجهيز جيش العسرة',
              durationSeconds: 1980,
              audioUrl: 'https://media.sahihazkar.org/books/arbaoon/vol3/session01.mp3',
              videoUrl: null,
              summaryOrContent: 'قال النبي ﷺ: «أَلَا أَسْتَحِي مِنْ رَجُلٍ تَسْتَحِي مِنْهُ الْمَلَائِكَةُ» (1).',
              footnotes: '(1) أخرجه مسلم (2401).',
              quranReferences: null
            }
          ]
        }
      ],
      sessions: []
    },
    {
      id: 'b-sharh-azkar',
      title: 'شرح صحيح الأذكار — واحة الذاكرين',
      subtitle: 'شرح تفصيلي للأذكار النبوية الثابتة في الصحيحين والسنن',
      authorName: 'الشيخ د. وليد بن أمين الرفاعي',
      coverGradient: 'linear-gradient(145deg, #1B5E20, #43A047)',
      description: 'شرح منهجي لأبواب الأذكار اليومية وأذكار السفر والمناسك مع تخريج الأحاديث وبيان معانيها.',
      pdfDownloadUrl: 'https://t.me/Waleed_Alrafaee/50',
      volumes: [
        {
          id: 'vol-azkar-daily',
          bookId: 'b-sharh-azkar',
          order: 1,
          title: 'المجلد الأول: فقه أذكار الصباح والمساء والنوم',
          sessions: [
            {
              id: 'sess-azkar-1',
              bookId: 'b-sharh-azkar',
              volumeId: 'vol-azkar-daily',
              order: 1,
              title: 'الدرس الأول: فضل الذكر وضوابط صحة أذكار الصباح والمساء',
              durationSeconds: 2410,
              audioUrl: 'https://media.sahihazkar.org/books/sharh-azkar/vol1/lesson01.mp3',
              videoUrl: 'https://media.sahihazkar.org/books/sharh-azkar/vol1/lesson01.m3u8',
              summaryOrContent: 'شرح معنى «سيد الاستغفار» وبيان شروط التحصين النبوي بآية الكرسي والمعوذات (1).',
              footnotes: '(1) راجع قسم الأذكار اليومية في التطبيق للاطلاع على النصوص الكاملة.',
              quranReferences: [{ surahNumber: 2, startAyah: 255, endAyah: 255 }]
            }
          ]
        },
        {
          id: 'vol-azkar-hajj',
          bookId: 'b-sharh-azkar',
          order: 2,
          title: 'المجلد الثاني: أذكار الحج والعمرة ويوم عرفة',
          sessions: [
            {
              id: 'sess-azkar-hajj-1',
              bookId: 'b-sharh-azkar',
              volumeId: 'vol-azkar-hajj',
              order: 1,
              title: 'الدرس الأول: معاني التلبية والذكر يوم عرفة',
              durationSeconds: 1750,
              audioUrl: 'https://media.sahihazkar.org/books/sharh-azkar/vol2/lesson01.mp3',
              videoUrl: null,
              summaryOrContent: 'وقفة إيمانية مع حديث خير الدعاء دعاء يوم عرفة وما يُستحب للحاج وغير الحاج في العشر الأوائل من ذي الحجة (1).',
              footnotes: '(1) أخرجه الترمذي (3585).',
              quranReferences: null
            }
          ]
        }
      ],
      sessions: []
    },
    // BOOK WITHOUT VOLUMES (volumes: []) -> Skips Volumes Screen directly to Sessions Screen!
    {
      id: 'b-salawat-book',
      title: 'السور والآيات التي قرأ بها رسول الله ﷺ في الصلوات',
      subtitle: 'كتاب مستقل بدون مجلدات — دروس مباشرة',
      authorName: 'الشيخ د. وليد بن أمين الرفاعي',
      coverGradient: 'linear-gradient(145deg, #0D47A1, #1976D2)',
      description: 'دراسة حديثية فقهية للسور التي داوم النبي ﷺ على قراءتها في الفجر والجمعة والوتر والعيدين.',
      pdfDownloadUrl: 'https://www.alukah.net/library/0/164906/',
      volumes: [], // EMPTY -> triggers optional-volumes skip rule (Spec 002 §2)
      sessions: [
        {
          id: 'sess-salawat-1',
          bookId: 'b-salawat-book',
          volumeId: null,
          order: 1,
          title: 'الدرس الأول: هديه ﷺ في القراءة بصلاة الفجر والجمعة',
          durationSeconds: 1540,
          audioUrl: 'https://media.sahihazkar.org/books/salawat/lesson01.mp3',
          videoUrl: 'https://media.sahihazkar.org/books/salawat/lesson01.mp4',
          summaryOrContent: 'تأملات في قراءة سورة الأعلى والغاشية في صلاة الجمعة والعيدين، وسر تكرار سورة الإخلاص في الوتر (1).',
          footnotes: '(1) انظر كتاب السور والآيات التي قرأ بها رسول الله ﷺ في الصلوات، طبعة الألوكة.',
          quranReferences: [
            { surahNumber: 87, startAyah: 1, endAyah: 5 },
            { surahNumber: 112, startAyah: 1, endAyah: 4 }
          ]
        },
        {
          id: 'sess-salawat-2',
          bookId: 'b-salawat-book',
          volumeId: null,
          order: 2,
          title: 'الدرس الثاني: القراءة في صلاة الوتر وقيام الليل',
          durationSeconds: 1320,
          audioUrl: null,
          videoUrl: 'https://media.sahihazkar.org/books/salawat/lesson02.mp4', // Video-only example!
          summaryOrContent: 'بيان الروايات الصحيحة في القراءة بركعات الوتر الثلاث (الأعلى، الكافرون، الإخلاص) وما يقال بعد السلام (1).',
          footnotes: '(1) أخرجه النسائي (1702) وأبو داود (1423).',
          quranReferences: [{ surahNumber: 109, startAyah: 1, endAyah: 6 }]
        }
      ]
    },
    // ANOTHER BOOK WITHOUT VOLUMES (includes text-only + audio-only sessions)
    {
      id: 'b-wasareoo',
      title: 'وسارعوا إلى مغفرة من ربكم ورحمة',
      subtitle: 'رسالة إيمانية في أسباب المغفرة ودخول الجنة',
      authorName: 'الشيخ د. وليد بن أمين الرفاعي',
      coverGradient: 'linear-gradient(145deg, #6A1B9A, #8E24AA)',
      description: 'مجموعة مجالس مختصرة بدون مجلدات حول صفات المتقين والمسارعة في الخيرات.',
      pdfDownloadUrl: 'https://t.me/Waleed_Alrafaee/130',
      volumes: [],
      sessions: [
        {
          id: 'sess-wasareoo-1',
          bookId: 'b-wasareoo',
          volumeId: null,
          order: 1,
          title: 'المجلس الأول: صفات المتقين في سورة آل عمران',
          durationSeconds: 1190,
          audioUrl: 'https://media.sahihazkar.org/books/wasareoo/session01.mp3',
          videoUrl: null,
          summaryOrContent: 'تفسير قوله تعالى: ﴿وَسَارِعُوا إِلَىٰ مَغْفِرَةٍ مِّن رَّبِّكُمْ﴾ وبيان منزلة كظم الغيظ والعفو عن الناس (1).',
          footnotes: '(1) سورة آل عمران: الآيتان 133–134.',
          quranReferences: [{ surahNumber: 3, startAyah: 133, endAyah: 134 }]
        },
        {
          id: 'sess-wasareoo-2',
          bookId: 'b-wasareoo',
          volumeId: null,
          order: 2,
          title: 'المجلس الثاني: فوائد مكتوبة في الاستغفار والتوبة (نص فقط)',
          durationSeconds: null,
          audioUrl: null,
          videoUrl: null, // Text-only session example!
          summaryOrContent: 'هذا المجلس مثال لدرس نصي فقط (بدون ملف صوتي أو مرئي) حيث لا تظهر عناصر المشغّل غير المتوفرة التزاماً بقاعدة مرونة الوسائط (1).',
          footnotes: '(1) Spec 002 §3: Unavailable media controls are never shown.',
          quranReferences: null
        }
      ]
    }
  ];

  return {
    BISMILLAH,
    QURAN_DB,
    MASTER_ZIKERS,
    MODULE_PARTITIONS,
    BOOKS_CATALOG
  };
})();
