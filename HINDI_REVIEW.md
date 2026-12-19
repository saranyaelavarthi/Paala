# Hindi review sheet

Every Hindi string in Paala, with its English meaning, for a native speaker to check. All Hindi here is a first draft written without a native speaker. Please mark each row OK or give a fix in the last column.

Rows marked **PAST** are the replay lines. They describe a night that is over (16 Jan 2023), so they use past tense: "was likely", "would have been".

Things to check in particular: farming words (कूँड़, सिंचाई, पाला), polite level, and whether the sentences sound right when spoken by a voice (Polly, voice Kajal, hi-IN).

## 1. Advice sentences (rules/advice.csv, also spoken in the voice note)

| Crop / stage | Hindi | English meaning | Source | Check |
|---|---|---|---|---|
| mustard seedling, mustard vegetative, mustard pod | आज रात पाला पड़ने की संभावना है। शाम को हल्की सिंचाई करें, नम मिट्टी फसल को गर्म रखती है। | Frost is likely tonight. Give a light irrigation this evening; moist soil keeps the crop warmer. | https://www.krishijagran.com/agriculture-world/pau-issues-advisory-for-farmers-warns-against-upcoming-cold-wave-week/ | |
| mustard flowering | आज रात पाला पड़ने की संभावना है। फूल वाली सरसों में सिंचाई न करें। | Frost is likely tonight. Do not irrigate the flowering mustard. | https://www.krishijagran.com/agriculture-world/pau-issues-advisory-for-farmers-warns-against-upcoming-cold-wave-week/ | |
| potato emergence, potato vegetative, potato tuber_bulking, potato maturity | आज रात पाला पड़ने की संभावना है। आलू में कूँड़ (नाली) से सिंचाई करने पर पाले का नुकसान काफ़ी हद तक रुकता है, ऐसा बताया गया है। | Frost is likely tonight. Furrow irrigation has been reported to prevent frost damage in potato to a large extent. | https://epubs.icar.org.in/index.php/IndFarm/article/view/49947 | |

## 2. Voice-note and alert templates (backend)

The voice note says: [replay notice, replays only] + advice sentence from section 1. The reminder at 21:00 plays the same voice note again.

| Where | Hindi | English meaning | Check |
|---|---|---|---|
| Replay notice (voice, alert screen). **PAST** | रीप्ले: यह 16 जनवरी 2023 का असली मौसम है, {ज़िला}। आज रात का पूर्वानुमान नहीं है। | Replay: this is real weather from 16 Jan 2023, {district}. It is not tonight's forecast. | |
| Replay advice, start of sentence (replaces "आज रात पाला पड़ने की संभावना है।"). **PAST** | उस रात पाला पड़ने की संभावना थी। उस समय सलाह यह होती: {सलाह} | On that night frost was likely. The advice then would have been: {advice} | |
| Replay advice if the row has no standard start. **PAST** | उस रात की सलाह: {सलाह} | Advice for that night: {advice} | |
| Replay share text heading. **PAST** | रीप्ले: 16 जनवरी 2023 की रात / Replay: night of 16 Jan 2023 | Replay: night of 16 Jan 2023 | |
| WhatsApp share text heading | पाला चेतावनी / Frost warning (date) | Frost warning | |
| WhatsApp share text, risk line | खतरा / Risk: अधिक \| मध्यम \| कम | Risk: high | medium | low | |
| WhatsApp share text, source line | स्रोत / Source: {link} | Source: {link} | |
| District names (replay data) | जालंधर, हनुमानगढ़, भरतपुर | Jalandhar, Hanumangarh, Bharatpur | |

Note: the share text is bilingual on purpose (Hindi / English). "खतरा" may be better as "जोखिम"; please say which.

## 3. App screens (frontend/src/i18n/hi.json)

| Key | Hindi | English meaning | Check |
|---|---|---|---|
| appName | पाला | Paala | |
| skip | मुख्य भाग पर जाएँ | Skip to main content | |
| toggle | English | हिंदी | |
| myFields | मेरे खेत | My fields | |
| addField | खेत जोड़ें | Add a field | |
| noFields | अभी कोई खेत नहीं जुड़ा है। | No field added yet. | |
| register | खेत दर्ज करें | Register a field | |
| district | ज़िला | District | |
| districtPick | ज़िला चुनें | Pick a district | |
| useLocation | मेरी लोकेशन इस्तेमाल करें | Use my location | |
| locationSet | लोकेशन मिल गई | Location set | |
| locationFail | लोकेशन नहीं मिली। ज़िला चुनें। | Could not get location. Pick a district. | |
| crop | फ़सल | Crop | |
| stage | अवस्था | Stage | |
| save | दर्ज करें | Register | |
| needAll | ज़िला/लोकेशन, फ़सल और अवस्था चुनें। | Pick a location, crop and stage. | |
| chooseCrop | फ़सल चुनें | Choose crop | |
| chooseStage | अवस्था चुनें | Choose stage | |
| errCrop | कृपया फ़सल चुनें | Please choose the crop | |
| errStage | कृपया फ़सल की अवस्था चुनें | Please choose the crop stage | |
| privateLink | आपका निजी लिंक | Your private link | |
| privateLinkNote | यह लिंक सिर्फ़ अभी दिख रहा है। इसे सहेज लें। खो गया तो खेत दोबारा दर्ज करना होगा। | This link is shown only now. Save it. If it is lost, register the field again. | |
| copy | लिंक कॉपी करें | Copy link | |
| copied | कॉपी हो गया | Copied | |
| whatsapp | WhatsApp पर भेजें | Share on WhatsApp | |
| whatsappHint | इसे अपने गाँव के ग्रुप में भेजें | Forward this to your village group | |
| shareVoice | आवाज़ वाला संदेश भेजें | Share voice note | |
| shWarning | पाला चेतावनी | Frost warning (share text, line 1) | |
| shReplay | रीप्ले: 16 जनवरी 2023 की रात, {d} (असली मौसम, आज का पूर्वानुमान नहीं) | Replay: night of 16 Jan 2023, {d} (real weather, not today's forecast) | PAST |
| source label: PAU | PAU सलाह (कृषि जागरण के ज़रिए) | PAU advisory (via Krishi Jagran) | |
| source label: ICAR | ICAR इंडियन फ़ार्मिंग, CPRI वैज्ञानिक (2014) | ICAR Indian Farming, CPRI scientists (2014) | |
| openField | आज रात देखें | See tonight | |
| tonight | आज रात | Tonight | |
| loading | लोड हो रहा है… | Loading… | |
| error | कुछ गड़बड़ हुई। दोबारा कोशिश करें। | Something went wrong. Try again. | |
| retry | दोबारा कोशिश करें | Try again | |
| noAlert | आज रात पाले की चेतावनी नहीं है। | No frost warning tonight. | |
| risk | पाले का ख़तरा | Frost risk | |
| high | अधिक | High | |
| medium | मध्यम | Medium | |
| low | कम | Low | |
| advice | सलाह | Advice | |
| source | स्रोत | Source | |
| unverified | यह सलाह अभी जाँची नहीं गई है। | This advice is not verified yet. | |
| listen | आवाज़ में सुनें | Listen | |
| whatDidYouDo | किसान ने आज रात क्या किया? | What did the farmer do tonight? |  |
| irrigated | सिंचाई की | Irrigated | |
| covered | ढका | Covered | |
| skipped | कुछ नहीं किया | Skipped | |
| replied | जवाब दर्ज हो गया: | The reply is saved: |  |
| closed | जवाब की समय सीमा ख़त्म हो गई। | The reply window has closed. | |
| morning | सुबह की जाँच | Morning check | |
| morningQ | क्या किसान को फ़सल में पाले का नुकसान दिखा? | Does the farmer see frost damage on the crop? |  |
| whatDidYouDoReplay | किसान ने उस रात क्या किया? | What did the farmer do that night? | PAST |
| morningAsk | किसान से ग्रुप में या फ़ोन पर पूछें, फिर जवाब दर्ज करें। | Ask the farmer in the group or by phone, then record the answer. |  |
| playVoice | ▶ हिंदी आवाज़ सुनें ({n}s) | ▶ Play Hindi voice note ({n}s) |  |
| pauseVoice | ⏸ आवाज़ रोकें ({n}s) | ⏸ Pause voice note ({n}s) |  |
| replayBanner | 16 जनवरी 2023 का असली मौसम, {d}। आज रात का पूर्वानुमान नहीं है। | Real weather from 16 Jan 2023, {d}. Not tonight's forecast. | PAST |
| sigMin | न्यूनतम | Min |  |
| sigClear | साफ़ आसमान | clear sky |  |
| sigPartly | कुछ बादल | partly cloudy |  |
| sigCloudy | बादल छाए | cloudy |  |
| sigLight | हल्की हवा | light wind |  |
| sigModerate | मध्यम हवा | moderate wind |  |
| sigStrong | तेज़ हवा | strong wind |  |
| sigDew | ओस बिंदु | dew point |  |
| demoReplayNotice | 16 जनवरी 2023 का असली मौसम, हनुमानगढ़। आज रात का पूर्वानुमान नहीं है। | Real weather from 16 Jan 2023, Hanumangarh. Not tonight's forecast. | PAST |
| tlReply | स्वयंसेवक या किसान जवाब दर्ज करता है | Volunteer or farmer records the reply |  |
| tlSite | वह ऐप जिसे स्वयंसेवक या किसान खोलता है | The app the volunteer or farmer opens |  |
| lpRoles | गाँव का स्वयंसेवक खेत दर्ज करता है, हिंदी आवाज़ वाला संदेश गाँव के WhatsApp ग्रुप में भेजता है, और ग्रुप में या फ़ोन पर पूछकर दर्ज करता है कि हर किसान ने क्या किया (सिंचाई की, ढका या कुछ नहीं किया) और सुबह नुकसान का जवाब। स्मार्टफ़ोन वाला किसान अपने खेत का लिंक खोलकर सीधे जवाब दे सकता है। | A village volunteer registers the fields, forwards the Hindi voice note to the village WhatsApp group, and records what each farmer did (Irrigated, Covered or Skipped) and the morning damage answer, after asking in the group or by phone. A farmer with a smartphone can open their own field link and reply directly. |  |
| yes | हाँ | Yes | |
| no | नहीं | No | |
| unsure | पता नहीं | Not sure | |
| thanks | धन्यवाद। जवाब दर्ज हुआ। | Thank you. The answer is saved. |  |
| remove | हटाएँ | Remove | |
| mockBanner | डेमो डेटा | Demo data | |
| back | वापस | Back | |
| volunteerHint | आप कई किसानों के खेत इसी फ़ोन से जोड़ सकते हैं। | You can add many farmers’ fields on this phone. | |
| label | किसान का नाम या निशान (सिर्फ़ इस फ़ोन पर) | Farmer label (kept on this phone only) | |
| openApp | ऐप खोलें | Open the app | |
| heroLabel | रात भर खेत पर पाला: शाम 5 बजे से सुबह 6:30 तक | Frost over a field overnight, from 5 pm to 6:30 am | |
| heroAlert | पाला एप आज रात के मौसम का अनुमान पढ़ता है। ख़तरा अधिक: हिंदी में आवाज़ वाला संदेश जाता है। | Paala reads tonight’s forecast for the field. Risk high: a Hindi voice note goes out. | |
| heroReply | स्वयंसेवक जवाब दर्ज करता है: सिंचाई की, ढका या कुछ नहीं किया। | The volunteer records the reply: irrigated, covered or skipped. |  |
| heroFrost | आधी रात के बाद तापमान पाले की रेखा के पास पहुँचता है। फ़सल पर पाला जमता है। | Past midnight the temperature nears the frost line. Frost forms on the crop. | |
| heroMorning | सुबह की जाँच: क्या पाले से नुकसान हुआ? | Morning check: did frost damage the crop? | |
| heroHeadline | पाला पड़ने से पहले, आपकी भाषा में चेतावनी | A frost warning before the frost, in your language | |
| heroSub | आपके खेत, आपकी फ़सल और आज रात के लिए पाले की चेतावनी, हिंदी आवाज़ में। | A frost warning for your field, your crop and tonight, spoken in Hindi. | |
| heroTagAlert | चेतावनी | Alert | |
| heroTagReply | जवाब | Reply | |
| heroTagMorning | सुबह की जाँच | Morning check | |
| demoTitle | डेमो: पाले की एक रात | Demo: one frost night | |
| demoNote | नमूना डेटा। कुछ भेजा नहीं जाता। | Sample data. Nothing is sent. | |
| demoStep | चरण | Step | |
| demoOf | / | of | |
| demoNext | आगे | Next | |
| demoBack | पीछे | Back | |
| demoRestart | फिर से शुरू करें | Start again | |
| demoT1 | 17:00 चेतावनी | 17:00 Alert | |
| demoT2 | 19:40 जवाब | 19:40 Reply | |
| demoT3 | 06:30 सुबह की जाँच | 06:30 Morning check | |
| demoD1 | शाम 5 बजे की जाँच में रात ठंडी और साफ़ मिलती है। आवाज़ वाला संदेश गाँव के ग्रुप में भेजने के लिए तैयार है। | The 17:00 check finds a cold, clear night. A voice note is ready to forward to the village group. |  |
| demoD2 | स्वयंसेवक दर्ज करता है कि किसान ने क्या किया, या किसान अपने फ़ोन से खुद जवाब देता है। जवाब न आए तो रात 9 बजे याद दिलाया जाता है। | The volunteer records what the farmer did, or the farmer replies from their own phone. A reminder is sent at 21:00 if there is no reply. |  |
| demoD3 | अगली सुबह स्वयंसेवक दर्ज करता है कि किसान को फ़सल में पाले का नुकसान दिखा या नहीं। | Next morning the volunteer records whether the farmer sees frost damage. |  |
| demoAdviceHi | आज रात पाला पड़ने की संभावना है। फूल वाली सरसों में सिंचाई न करें। | आज रात पाला पड़ने की संभावना है। फूल वाली सरसों में सिंचाई न करें। | |
| demoAdviceEn | Frost is likely tonight. Do not irrigate the flowering mustard. | Frost is likely tonight. Do not irrigate the flowering mustard. | |
| demoField | सरसों, फूल आना, हनुमानगढ़ | Mustard, flowering, Hanumangarh | |
| replayBtn | पाले की एक असली रात दोबारा देखें | Replay a real frost night | |
| replayBusy | रीप्ले शुरू हो रहा है… | Starting the replay… | |
| replayLimit | आज के 3 रीप्ले पूरे हो गए। | You have used today's 3 replays. | |
| replayExists | आज रात का असली अलर्ट पहले से है, इसलिए रीप्ले नहीं। | A real alert is already here for tonight, so no replay. | |
| replayWait **PAST** | रीप्ले चल रहा है। अलर्ट कुछ सेकंड में दिखेगा। | The replay is on its way. The alert appears in a few seconds. | |
| replayBadge | रीप्ले | REPLAY | |
| demoReplayNotice **PAST** | रीप्ले: यह 16 जनवरी 2023 का असली मौसम है, हनुमानगढ़। आज रात का पूर्वानुमान नहीं है। | Replay: real weather from 16 Jan 2023, Hanumangarh. Not tonight's forecast. | |
| demoReplayRisk | मध्यम (68/100) | Medium (68/100) | |
| replayHeading **PAST** | 16 जनवरी 2023 की रात | Night of 16 Jan 2023 | |
| demoReplayAdviceHi **PAST** | उस रात पाला पड़ने की संभावना थी। उस समय सलाह यह होती: फूल वाली सरसों में सिंचाई न करें। | उस रात पाला पड़ने की संभावना थी। उस समय सलाह यह होती: फूल वाली सरसों में सिंचाई न करें। | |
| demoReplayAdviceEn | On that night frost was likely. The advice then would have been: Do not irrigate the flowering mustard. | On that night frost was likely. The advice then would have been: Do not irrigate the flowering mustard. | |
| awsTitle | AWS पर बना | Built on AWS | |
| awsBody | पाला AWS पर ap-south-1 (मुंबई) में चल रहा है: EventBridge Scheduler (शाम 5 बजे की जाँच), Lambda, Step Functions (रात 9 बजे की याद और सुबह 6:30 की जाँच का इंतज़ार), DynamoDB, Polly (हिंदी आवाज़), S3, API Gateway, Amplify। मौसम Open-Meteo से। | Paala is deployed on AWS in ap-south-1 (Mumbai): EventBridge Scheduler (17:00 check), Lambda, Step Functions (waits for the 21:00 reminder and the 06:30 check), DynamoDB, Polly (hi-IN voice), S3, API Gateway, Amplify. Weather from Open-Meteo. | |
| limitsTitle | सीमाएँ | Limits | |
| limitLive | पूरा चक्र (स्कोर, चेतावनी, Polly की आवाज़, जवाब, याद दिलाना, सुबह की जाँच) 16 जनवरी 2023 के रीप्ले से AWS पर सच में चलाकर देखा गया। शाम 5 बजे की रोज़ की जाँच अभी किसी असली पाले की रात में नहीं चली है। | The full loop (score, alert, Polly voice note, reply, reminder, morning check) was run live on AWS using the 16 Jan 2023 replay. The nightly 17:00 run has not yet fired on a real frost night. | |
| lpProblemTitle | समस्या | The problem | |
| lpProblem | पाले की एक रात रबी की फ़सल बर्बाद कर सकती है। मौसम का अनुमान पूरे ज़िले का होता है, पर किसान को जानना होता है कि अपने एक खेत में आज रात, अँधेरा होने से पहले, क्या करना है। लिखा हुआ अनुमान समझकर उस पर अमल करना भी कठिन है। | One frost night can ruin a rabi crop. Forecasts are for a district, but a farmer needs to know what to do in one field, tonight, before dark. A text forecast is also hard to act on. | |
| lpOppTitle | एक ही रात, उलटी सलाह | Same night, opposite advice | |
| lpOppMustard | फूल वाली सरसों | Flowering mustard | |
| lpOppMustardAdvice | सिंचाई न करें। | Do not irrigate. | |
| lpOppPotato | आलू | Potato | |
| lpOppPotatoAdvice | आलू में कूँड़ (नाली) से सिंचाई करने पर पाले का नुकसान काफ़ी हद तक रुकता है, ऐसा बताया गया है। | Furrow irrigation has been reported to prevent frost damage in potato to a large extent. | same wording as the advice table |
| lpOppNote | सलाह सिर्फ़ हमारी सलाह-तालिका से आती है। हर पंक्ति में उसका स्रोत दिया है। | Advice comes only from our advice table. Each row cites its source. | |
| lpMegTitle | पाला और मेघदूत | Paala and Meghdoot | |
| lpMeg | मेघदूत देश का कृषि-मौसम सलाह ऐप है, जिसकी सलाह ज़िले के स्तर पर होती है। पाला एक ही छोटा काम करता है: एक दर्ज खेत के लिए पाले का स्कोर, उसकी फ़सल और अवस्था की सलाह, हिंदी आवाज़ में संदेश, किसान का जवाब, याद दिलाना और सुबह की जाँच। यह मेघदूत की जगह नहीं लेता। (हमने दोनों की तुलना असली खेतों पर नहीं की है।) | Meghdoot is the national agro-weather advisory app, with advice at district level. Paala does one narrow job: a frost score for one registered field, advice for its crop and stage, a Hindi voice note, a reply from the farmer, a reminder and a morning check. It does not replace Meghdoot. (We have not compared the two on real farms.) | |
| lpReplayTitle | रीप्ले: जनवरी 2023 | Replay: January 2023 | |
| lpLimitDrafts | सलाह की पंक्तियाँ अभी मसौदा हैं। स्रोत और हिंदी शब्दों की जाँच बाकी है। | Advice rows are drafts. Sources and Hindi wording still need checking. | |
| lpLimitReplay | रीप्ले में समाचार में बताई गई पाले की अवधि ली गई है, मौसम-केंद्र का आँकड़ा नहीं, और मौसम का चिकना किया हुआ ग्रिड। | The replay uses a news-reported frost window, not station data, and a smoothed weather grid. | |
| lpLimitScope | सिर्फ़ सरसों और आलू। कोई पुश नोटिफ़िकेशन या SMS नहीं: कोई ऐप खोलता है (स्वयंसेवक, या स्मार्टफ़ोन वाला किसान)। | Only mustard and potato. No push notification or SMS: someone opens the app (the volunteer, or a farmer with a smartphone). |  |
| rpFailed | रीप्ले के नतीजे लोड नहीं हो सके। | Replay results could not be loaded. | |
| rpRegion | रीप्ले तालिका | Replay table | |
| rpCaption | ज़िले के हिसाब से रीप्ले के नतीजे | Replay results by district | |
| rpDistrict | ज़िला | District | |
| rpInside | अवधि के भीतर चेतावनी | Warned in window | |
| rpMissed | चूक | Missed | |
| rpOutside | अवधि के बाहर चेतावनी | Warned outside | |
| rpOf | में से | of | |
| rpTruth | सच्चाई का आधार: समाचार में बताई गई पाले की अवधि (Down To Earth, जनवरी 2023), मौसम-केंद्र का आँकड़ा नहीं | Truth: news-reported frost window (Down To Earth, Jan 2023), NOT station data | |
| rpReported | समाचार में बताया | reported | |
| rpWeak | कमज़ोर सबूत | weak | |
| rpNote | जब बताया गया पाला शुरू हुआ (16–18 जनवरी) तब स्कोर ने चेतावनी दी, पर 19–21 जनवरी को हर ज़िले में चुप रहा। हम नहीं कह सकते कि ये सच में चूक थीं या तब तक पाला ख़त्म हो चुका था। अवधि के बाहर की चेतावनियाँ पक्की झूठी चेतावनी साबित नहीं हैं। सीमाएँ रीप्ले से पहले तय की गईं और बाद में बदली नहीं गईं। | The score warned when the reported frost spell began (16–18 Jan) but went quiet on 19–21 Jan in every district. We cannot tell if those were real misses or if the frost had ended. Warnings outside the window are not proven false alarms. Thresholds were fixed before the replay and not changed after. | |
| fieldMissing | यह खेत इस फ़ोन पर सेव नहीं है। | This field is not saved on this phone. | |

## 4. Crop, stage and district names (frontend/src/lib/i18n.tsx)

| English | Hindi | Check |
|---|---|---|
| Mustard | सरसों | |
| Potato | आलू | |
| Seedling | अंकुर | |
| Vegetative | बढ़वार | |
| Flowering | फूल आना | |
| Pod | फली बनना | |
| Emergence (potato) | अंकुरण | |
| Tuber bulking | कंद बनना | |
| Maturity | पकना | |
| Hanumangarh | हनुमानगढ़ | |
| Bharatpur | भरतपुर | |
| Jalandhar | जालंधर | |

## 5. Page title

| Hindi | English | Check |
|---|---|---|
| Paala – पाला चेतावनी | Paala: frost warning | |

The offline demo data in frontend/src/lib/api.ts repeats the sentences from sections 1 and 2, so fixes there must be copied in both places.

