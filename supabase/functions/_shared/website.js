export const areas = {rung:870,rapee:800};
const entries={
 liveAsk:["Talk to staff","คุยกับพนักงาน","转人工","Связаться с сотрудником"],
 liveAgent:["Villa team","พนักงานวิลล่า","别墅工作人员","Команда виллы"],
 liveWaiting:["Your request is in the team’s inbox. AI is paused. Stay on this site for the reply or leave an email message.","ส่งคำขอให้ทีมงานแล้ว AI หยุดตอบชั่วคราว เปิดหน้านี้ไว้เพื่อรอคำตอบ หรือฝากข้อความและอีเมลให้ทีมงานติดต่อกลับได้ค่ะ","已通知团队，AI 已暂停。请保留此页面等待回复或留下电子邮件。","Команда уведомлена, ИИ на паузе. Оставьте страницу открытой для ответа или оставьте сообщение с почтой."],
 liveQueue:["Waiting for staff","รอพนักงานตอบ","等待人工回复","Ожидаем сотрудника"],
 liveTaken:["A member of the villa team has joined. AI is paused.","พนักงานเข้ามาดูแลแชทนี้แล้ว AI หยุดตอบชั่วคราว","已接入人工客服，AI 已暂停。","Сотрудник подключился. ИИ на паузе."],
 liveAuto:["The AI assistant is available again.","ส่งต่อให้ผู้ช่วย AI แล้วค่ะ","AI 助手已恢复。","ИИ снова на связи."],
 liveClosed:["This chat has ended.","จบการสนทนาแล้ว","会话已结束。","Диалог завершён."],
 liveNew:["Start a new chat","เริ่มแชทใหม่","开始新对话","Начать новый чат"],
 liveOlder:["Earlier messages","ดูข้อความก่อนหน้า","较早的消息","Предыдущие сообщения"],
 liveNote:["Chat is saved for the villa team. AI questions may go to Gemini. Do not send sensitive data.","ทีมงานเก็บประวัติแชทเพื่อให้บริการ คำถามถึง AI อาจส่งให้ Gemini โปรดอย่าส่งข้อมูลสำคัญ","聊天记录将提供给别墅团队。AI 问题可能会发送至 Gemini。请勿发送敏感信息。","Чат сохраняется для команды. Вопросы ИИ могут передаваться Gemini. Не отправляйте конфиденциальные данные."],
 livePrivate:["Saved for the villa team. AI is paused.","ทีมงานเก็บประวัติเพื่อให้บริการ ขณะนี้ AI หยุดตอบ","聊天记录将提供给别墅团队，AI 已暂停。","Чат сохраняется для команды. ИИ на паузе."],
 liveFailed:["Message could not be sent. Try again.","ส่งข้อความไม่ได้ ลองอีกครั้งค่ะ","无法发送，请重试。","Не удалось отправить сообщение. Повторите попытку."],
 liveAlert:["New reply","มีข้อความใหม่","新回复","Новый ответ"],
 chatRates:["Rates & capacity","ราคาและจำนวนคน","房价及人数","Цены и вместимость"],
 chatHours:["Check-in & out","เวลาเข้า–ออก","入住和退房时间","Заезд и выезд"],
 chatMap:["Maps & travel","แผนที่และการเดินทาง","地图和交通","Карта и дорога"],
 chatContact:["Talk to the team","ติดต่อพนักงาน","联系员工","Связаться с командой"],
 chatServices:["Villa services","บริการของวิลล่า","别墅服务","Услуги виллы"],
 chatDates:["Available dates","วันว่าง","可订日期","Свободные даты"],
 chatInquiry:["Leave a message","ฝากข้อความถึงทีม","给团队留言","Оставить сообщение"],
 inquiryConsent:["Send my email and this message to the villa team so they can reply. This form does not use AI.","ยินยอมให้ทีมวิลล่าใช้ข้อความและอีเมลเพื่อติดต่อกลับ แบบฟอร์มนี้ไม่ส่งข้อมูลให้ AI","同意团队使用我的电子邮件及留言回复我，此表单不使用 AI。","Я согласен на обработку почты и сообщения командой виллы для ответа. Форма не использует ИИ."],
 inquirySent:["Message received. The team can reply by email.","ทีมงานได้รับข้อความแล้ว และสามารถตอบกลับทางอีเมลได้","留言已收到，团队可通过邮件回复。","Сообщение получено. Команда сможет ответить по почте."],
 chatOptions:["More questions","หัวข้ออื่น","其他问题","Другие вопросы"],
 chatReview:["Review dates & request","ดูวันพักและส่งคำขอ","核对日期并申请","Проверить даты и отправить запрос"],
 layouts:["Choose a layout","เลือกเลย์เอาต์","选择页面布局","Выбрать макет"],
 terraceTitle:["Life by the Andaman Sea","พักริมทะเลอันดามัน","安达曼海畔的假日","Отдых у моря"],
 terraceIntro:["Wake up above Ao Po Bay or spend the afternoon by a garden pool in Surin.","ตื่นมาชมวิวอ่าวปอ หรือพักผ่อนยามบ่ายริมสระในสวนที่สุรินทร์","在奥波湾的晨光中醒来，或在苏林的花园泳池旁度过午后。","Встречайте утро над заливом Ао-По или проведите день у бассейна в саду Сурина."],
 galleryTitle:["Find your villa in Phuket","เลือกวิลล่าในภูเก็ต","在普吉岛挑选您的别墅","Выберите виллу на Пхукете"],
 heroPhotos:["Villa slideshow","สไลด์ภาพวิลล่า","别墅照片轮播","Слайд-шоу вилл"],
 chatTitle:["Chat with our villa assistant","แชทกับผู้ช่วยวิลล่า","与别墅助手聊天","Чат с помощником"],
 chatTeam:["Villa assistant · AI","ผู้ช่วยวิลล่า · AI","别墅助手 · AI","Помощник · ИИ"],chatYou:["You","คุณ","您","Вы"],
 chatWelcome:["Welcome to Lifestyle Estate. What would you like to know about the villas or your stay?","สวัสดีค่ะ สนใจวิลล่าหลังไหน หรืออยากสอบถามเรื่องการเข้าพัก พิมพ์ข้อความไว้ได้เลยค่ะ","您好！想了解哪栋别墅，或有什么入住问题？欢迎留言。","Добро пожаловать в Lifestyle Estate! Что вы хотели бы узнать о виллах или предстоящем отдыхе?"],
 chatAbout:["About","สอบถามเรื่อง","咨询主题","Тема"],chatPlaceholder:["Type a message…","พิมพ์ข้อความ…","输入消息…","Напишите сообщение…"],chatSend:["Send message","ส่งข้อความ","发送消息","Отправить сообщение"],
 requestNote:["Our team will follow up by email.","ทีมงานจะติดต่อกลับทางอีเมล","我们的团队将通过电子邮件与您联系。","Мы свяжемся с вами по электронной почте."],
 chatNote:["AI by Gemini · Avoid sending sensitive information.","แชทกับ Gemini AI · โปรดอย่าส่งข้อมูลสำคัญ","由 Gemini AI 提供支持 · 请勿发送敏感信息","Чат с Gemini · Не отправляйте конфиденциальные данные"],
 chatOffline:["Chat is offline. You can still request a stay below.","แชทยังไม่เปิดให้บริการ ส่งคำขอเข้าพักด้านล่างได้ค่ะ","聊天暂不可用，请在下方提交入住申请。","Чат недоступен. Отправьте запрос на проживание ниже."],
 chatError:["No reply yet. Please retry or request a stay.","ยังตอบไม่ได้ในขณะนี้ กรุณาลองอีกครั้งหรือส่งคำขอเข้าพัก","暂时无法回复，请重试或提交入住申请。","Не удалось ответить. Повторите попытку или отправьте запрос."],
 tryLater:["Message limit reached. Please try again later.","ถึงขีดจำกัดข้อความแล้ว กรุณาลองใหม่ภายหลัง","已达到消息上限，请稍后再试。","Достигнут лимит сообщений. Повторите позже."],
 thinking:["Replying…","กำลังตอบ…","正在回复…","Отвечаем…"],
 guestName:["Full name","ชื่อและนามสกุล","姓名","Имя и фамилия"],email:["Email","อีเมล","邮箱","Эл. почта"],
 consent:["Use my name and email to handle this stay request.","ยินยอมให้ใช้ชื่อและอีเมลเพื่อติดต่อเรื่องคำขอนี้","同意使用我的姓名和邮箱处理此次入住申请。","Согласен на использование имени и почты для обработки запроса."],
 fee:["Fee per stay","ค่าบริการต่อการเข้าพัก","每次入住费用","Сбор за проживание"],
 minimum:["Minimum","ขั้นต่ำ","至少","Минимум"],
 requestError:["Could not send. Please try again.","ส่งคำขอไม่สำเร็จ กรุณาลองอีกครั้ง","发送失败，请重试。","Не удалось отправить. Повторите попытку."],
 changed:["The rate or dates have changed. Reload to check again.","ราคาหรือวันว่างเปลี่ยนไป กรุณาโหลดหน้าใหม่","价格或日期有变，请刷新页面。","Цена или даты изменились. Обновите страницу."],
 paused:["Stay requests are temporarily closed.","ปิดรับคำขอเข้าพักชั่วคราว","暂停接受入住申请","Заявки временно не принимаются."],
 photos:["All photos","ภาพทั้งหมด","全部照片","Все фото"], exploreVilla:["Explore villa","สำรวจวิลล่า","探索别墅","Посмотреть виллу"],
 addGuests:["Add guests","เลือกจำนวนคน","添加住客","Число гостей"],seaView:["Sea view","วิวทะเล","海景","Вид на море"],
 villaHead0:["A Grand Villa with Breathtaking Sea Views","วิลล่ากว้างขวางพร้อมวิวทะเลอ่าวปอ","俯瞰奥波海湾的宽敞别墅","Просторная вилла с видом на залив"],
 villaHead1:["A Private Retreat in a Tropical Garden","บ้านพักส่วนตัวกลางสวนเขตร้อน","热带花园里的私人度假居所","Уединённая вилла в тропическом саду"],
 floorPlan:["3D floor plan","แปลนชั้น 3D","三维平面图","План виллы в 3D"], mapTile:["Map","แผนที่","地图","Карта"],booked:["Booked","จองแล้ว","已订","Занято"], free:["Free","ว่าง","可订","Свободно"],
 calendarSource:["Subject to confirmation","รอทีมงานยืนยัน","以确认为准","Требует подтверждения"], stayRate:["Rate for your dates","ราคาสำหรับวันเข้าพัก","所选日期价格","Стоимость за выбранные даты"],onRequest:["On request","รอเลือกวันที่","待选日期","По запросу"], checkDates:["Check dates","ตรวจสอบวันที่","检查日期","Проверить даты"],
 prevPhoto:["Previous photo","ภาพก่อนหน้า","上一张照片","Предыдущее фото"],nextPhoto:["Next photo","ภาพถัดไป","下一张照片","Следующее фото"], overview:["Villa exterior","ภายนอกวิลล่า","别墅外观","Вид на виллу"],planPreview:["Illustrated floor plan","ภาพแปลนชั้นตัวอย่าง","示意平面图","Схема планировки"],mapPreview:["Location sketch","แผนที่สังเขป","位置示意图","Схема проезда"],

 clearDate:["Clear date","ล้างวันที่","清除日期","Сбросить дату"],
 living:["Living room","ห้องนั่งเล่น","起居室","Гостиная"],sleep:["Bedroom","ห้องนอน","卧室","Спальня"],garden:["The garden","สวน","庭院","Сад"],dining:["Dining room","ห้องรับประทานอาหาร","餐厅","Столовая"],
brand:["Lifestyle Estate","Lifestyle Estate","Lifestyle Estate","Lifestyle Estate"],
navVillas:["Our villas","วิลล่าของเรา","私人别墅","Наши виллы"],exp:["Experiences","ประสบการณ์","度假体验","Впечатления"],story:["About us","เกี่ยวกับเรา","关于我们","О нас"],journal:["Journal","บันทึกจากภูเก็ต","岛屿手记","Журнал"],contact:["Contact","ติดต่อ","联系我们","Контакты"],
heroA:["Your private","วันพักผ่อนส่วนตัว","在普吉岛","Ваш отдых"],heroB:["escape in Phuket","ที่ภูเก็ต","私享悠然时光","на Пхукете"],island:["Phuket, Thailand","ภูเก็ต ประเทศไทย","泰国 · 普吉岛","Пхукет, Таиланд"],intro:["Two private villas with sea views and personal service.","วิลล่าส่วนตัวสองหลัง พร้อมวิวทะเลและบริการสำหรับคุณ","两栋私人别墅，坐拥海景，享专属服务。","Две частные виллы с видом на море и индивидуальным обслуживанием."],
explore:["Explore our villas","สำรวจวิลล่า","探索别墅","Выбрать виллу"],check:["Check availability","เช็กวันว่าง","查询空房","Проверить даты"],prev:["Previous villa","วิลล่าก่อนหน้า","上一栋","Предыдущая вилла"],next:["Next villa","วิลล่าถัดไป","下一栋","Следующая вилла"],slide:["Featured villa","วิลล่าที่แสดง","精选别墅","Вилла на фото"],
in:["Check-in","เช็กอิน","入住","Заезд"],out:["Check-out","เช็กเอาต์","退房","Выезд"],dates:["Add dates","เลือกวันที่","选择日期","Выбрать дату"],guests:["Guests","ผู้เข้าพัก","住客","Гости"],villa:["Villa","วิลล่า","别墅","Вилла"],any:["All villas","ทุกวิลล่า","全部别墅","Все виллы"],search:["Search","ค้นหา","查询","Найти"],
collection:["Beyond a place to stay","มากกว่าที่พัก","不止于居所","Больше, чем место для отдыха"],collectionIntro:["Lifestyle Estate offers two private villas in Phuket, with pools, sea views and personal service.","Lifestyle Estate มีวิลล่าส่วนตัวสองหลังในภูเก็ต พร้อมสระว่ายน้ำ วิวทะเล และบริการสำหรับคุณ","Lifestyle Estate 在普吉岛提供两栋私人别墅，配有泳池，享有海景和专属服务。","Две частные виллы Lifestyle Estate на Пхукете с бассейнами, видом на море и заботой о каждом госте."],
bedrooms:["bedrooms","ห้องนอน","间卧室","спален"],guestsUnit:["guests","คน","位住客","гостей"],pool:["Private pool","สระส่วนตัว","私人泳池","Свой бассейн"],detail:["View villa","ดูรายละเอียด","查看别墅","О вилле"],area0:["Ao Po, Phuket","อ่าวปอ ภูเก็ต","普吉岛 · 奥波","Ао-По, Пхукет"],area1:["Surin, Phuket","สุรินทร์ ภูเก็ต","普吉岛 · 苏林","Сурин, Пхукет"],
desc0:["A hillside home with an infinity pool looking out over the bay at Ao Po.","บ้านพักบนเนินเขาพร้อมสระอินฟินิตีที่มองออกไปยังอ่าวปอ","山坡上的私人宅邸，从无边泳池远望奥波海湾。","Дом на склоне холма с панорамным бассейном и видом на залив Ао-По."],desc1:["Thai pavilions and shaded terraces surround a pool in a tropical garden in Surin.","เรือนไทยและระเบียงร่มรื่นล้อมรอบสระว่ายน้ำกลางสวนเขตร้อนที่สุรินทร์","泰式凉亭与露台围绕泳池，隐于苏林的热带花园中。","Тайские павильоны и тенистые террасы окружают бассейн в тропическом саду Сурина."],
services:["Make the stay your own","เติมสีสันให้วันพักผ่อน","定制你的假期","Отдых по вашему вкусу"],chef:["Private chef","เชฟส่วนตัว","私人厨师","Личный повар"],chefText:["Dine together at your villa.","นั่งรับประทานอาหารร่วมกันที่วิลล่า","在别墅内共享一桌美味。","Соберитесь за ужином на своей вилле."],event:["Organize an event","จัดงานอีเวนต์","活动策划","Организация мероприятий"],eventText:["Birthdays, weddings and private parties.","งานวันเกิด งานแต่งงาน และปาร์ตี้ส่วนตัวที่วิลล่า","在别墅举办生日会、婚礼和私人派对。","Дни рождения, свадьбы и вечеринки."],transfer:["Airport transfer","รถรับส่งสนามบิน","机场接送","Трансфер из аэропорта"],transferText:["Plan your arrival and departure.","วางแผนการเดินทางถึงและวันกลับ","安排抵达与返程。","Запланируйте поездку до виллы и обратно."],
storyText:["Lifestyle Estate brings together two private homes in Phuket. Discover each one through its photographs, setting and spaces before choosing your dates.","Lifestyle Estate รวมบ้านพักส่วนตัวสองหลังในภูเก็ตให้คุณสำรวจผ่านภาพถ่าย ทำเล และพื้นที่ภายในก่อนเลือกวันพักผ่อน","Lifestyle Estate 汇集普吉岛两栋私人住宅。选择日期前，先从照片、环境和空间认识每一栋。","Lifestyle Estate объединяет две частные виллы на Пхукете. Посмотрите фотографии, познакомьтесь с окрестностями и выберите даты отдыха."],
article1:["A morning in Ao Po","เช้าวันหนึ่งที่อ่าวปอ","奥波的清晨","Утро в Ао-По"],article1body:["At Villa Rung Arun, the pool terrace opens toward the bay. Start here to watch the light move across the water before breakfast.","ที่วิลล่ารุ่งอรุณ ระเบียงสระเปิดออกสู่อ่าว ลองเริ่มต้นวันที่นี่เพื่อมองแสงเช้าเคลื่อนบนผิวน้ำก่อนอาหารเช้า","在 Villa Rung Arun，泳池露台面向海湾。在早餐前，静看晨光掠过水面。","На Villa Rung Arun терраса у бассейна выходит на залив. До завтрака отсюда приятно наблюдать, как утренний свет играет на воде."],
article2:["Garden living in Surin","วันพักผ่อนในสวนสุรินทร์","苏林的花园生活","В садах Сурина"],article2body:["A shaded pavilion, a pool and a few steps between them. The garden at Villa Arun Rapee invites an unhurried afternoon.","ศาลาร่มรื่นและสระว่ายน้ำอยู่ห่างกันเพียงไม่กี่ก้าว สวนที่วิลล่าอรุณรพีจึงเหมาะกับบ่ายวันสบาย","凉亭与泳池仅数步之遥，Villa Arun Rapee 的花园适合度过一个悠闲的午后。","От тенистого павильона до бассейна всего несколько шагов. Сад Villa Arun Rapee приглашает провести день без спешки."],
ask:["Enquire about a stay","สอบถามการเข้าพัก","咨询住宿","Спросить о проживании"],message:["Your message","ข้อความของคุณ","留言","Ваше сообщение"],close:["Close","ปิด","关闭","Закрыть"],menu:["Menu","เมนู","菜单","Меню"],language:["Language","ภาษา","语言","Язык"],home:["Home","หน้าแรก","首页","Главная"],
plan:["Plan your stay","วางแผนเข้าพัก","规划旅程","Спланируйте отдых"],select:["Choose your dates","เลือกวันเข้าพัก","选择日期","Выберите даты"],result:["Available villas","วิลล่าที่ว่าง","可订别墅","Свободные виллы"],pay:["Review your request","ตรวจสอบคำขอ","核对申请","Проверьте запрос"],confirmation:["Request received","ได้รับคำขอแล้ว","已收到申请","Запрос получен"],s1:["Search","ค้นหา","查询","Поиск"],s2:["Dates","วันที่","日期","Даты"],s3:["Review","ตรวจสอบ","核对","Проверка"],s4:["Request","ส่งคำขอ","申请","Запрос"],estimate:["Estimated total · Our team will confirm by email. No payment now.","ราคาโดยประมาณ · รอทีมงานยืนยันทางอีเมล ยังไม่มีการชำระเงิน","预估价格 · 以团队邮件确认为准，无需付款。","Предварительная стоимость. Ожидайте письма с подтверждением. Оплата не требуется."],
find:["Find available villas","ค้นหาวิลล่าที่ว่าง","查找可订别墅","Найти свободные виллы"],edit:["Change search","แก้ไขการค้นหา","修改查询","Изменить поиск"],choose:["Select villa","เลือกวิลล่านี้","选择此别墅","Выбрать виллу"],perNight:["per night","ต่อคืน","每晚","за ночь"],night:["nights","คืน","晚","ночей"],total:["Total for your stay","ยอดรวมการเข้าพัก","住宿总价","Итого за проживание"],confirm:["Send stay request","ส่งคำขอเข้าพัก","提交入住申请","Отправить запрос"],back:["Back","ย้อนกลับ","返回","Назад"],done:["Back to the estate","กลับหน้าแรก","返回首页","На главную"],receipt:["Request reference","เลขอ้างอิงคำขอ","申请编号","Номер запроса"],empty:["No villa is available for this search. Try different dates or fewer guests.","ไม่มีวิลล่าที่ว่างตามเงื่อนไขนี้ ลองเปลี่ยนวันที่หรือลดจำนวนผู้เข้าพัก","未找到符合条件的别墅。请尝试其他日期或减少人数。","Подходящих вилл нет. Попробуйте другие даты или уменьшите число гостей."],rangeError:["Choose a future stay with check-out after check-in.","เลือกวันเข้าพักตั้งแต่วันนี้ และวันเช็กเอาต์หลังวันเช็กอิน","请选择今天或之后的入住日期，退房须晚于入住。","Выберите заезд не раньше сегодняшнего дня, а выезд — после заезда."],
tour:["Villa tour","ทัวร์วิลล่า","别墅导览","Обзор виллы"],scrollTour:["Scroll to explore","เลื่อนเพื่อชมวิลล่า","滑动探索","Листайте, чтобы посмотреть"],exterior:["The exterior","ภายนอกวิลล่า","别墅外观","Вид снаружи"],terrace:["The pool terrace","ระเบียงริมสระ","泳池露台","Терраса у бассейна"],rooms:["Around the villa","มุมต่าง ๆ ในวิลล่า","别墅一览","На вилле"],phuket:["Phuket","ภูเก็ต","普吉岛","Пхукет"],top:["Back to top","กลับด้านบน","返回顶部","Наверх"],map:["Location","ทำเล","位置","Район"],change:["Change","เปลี่ยน","更改","Изменить"],menuClose:["Close menu","ปิดเมนู","关闭菜单","Закрыть меню"],skip:["Skip to villas","ข้ามไปยังวิลล่า","跳至别墅","Перейти к виллам"],nextMonth:["Next month","เดือนถัดไป","下个月","Следующий месяц"],prevMonth:["Previous month","เดือนก่อนหน้า","上个月","Предыдущий месяц"],blocked:["Unavailable","ไม่ว่าง","不可订","Недоступно"],book:["Book your stay","จองวิลล่า","预订住宿","Забронировать"]
};
const russianUnits = {
  guestsUnit: {one:"гость",few:"гостя",many:"гостей"},
  bedrooms: {one:"спальня",few:"спальни",many:"спален"},
  night: {one:"ночь",few:"ночи",many:"ночей"}
};
const englishSingular = {guestsUnit:"guest",bedrooms:"bedroom",night:"night"};
const russianPlurals = new Intl.PluralRules("ru");
export function copy(lang) {
  const index=["en","th","zh","ru"].indexOf(lang);
  const t=Object.fromEntries(Object.entries(entries).map(([key,values])=>[key,values[index]??values[0]]));
  const count=(key,n)=>{
    let word=t[key];
    if(lang==="ru") word=russianUnits[key][russianPlurals.select(n)] ?? word;
    if(lang==="en" && n===1) word=englishSingular[key];
    return n+" "+word;
  };
  return Object.assign(t,{count});
}

export function websiteCopy(site, lang) {
  const t = copy(lang);
  for (const key of Object.keys(t)) {
    if (typeof t[key] === "string")
      t[key] = site.copy[lang]?.[key] || t[key].replaceAll("Lifestyle Estate", () => site.brand);
  }
  t.policies = site.copy[lang]?.policies || "";
  return t;
}
