window.RG_STADION = '../assets/stadion.js?v=7168c99d2c';
/* texte.js — textele versiunii web: litere mici în loc de MAJUSCULE, fără emoji la titluri și butoane, etichete clare în română.
   Se aplică peste traducerile aplicației (i18n.js cheamă rgCase chiar înainte să scrie textul), deci fișierele aplicației rămân neatinse. */
(function () {
  'use strict';
  /* coloanele: ro, en, it, es, de, pt, ru, zh, fr, tr, bg, cs */
  var NOI = `
Intră în cont ca să vezi noutățile și ceilalți utilizatori.|Sign in to see the news and other users.|Accedi per vedere le novità e gli altri utenti.|Inicia sesión para ver las novedades y otros usuarios.|Melde dich an, um Neuigkeiten und andere Nutzer zu sehen.|Inicia sessão para ver as novidades e outros utilizadores.|Войдите, чтобы видеть новости и других пользователей.|登录即可查看动态和其他用户。|Connecte-toi pour voir les nouveautés et les autres utilisateurs.|Haberleri ve diğer kullanıcıları görmek için giriş yap.|Влез, за да видиш новините и другите потребители.|Přihlas se a uvidíš novinky a ostatní uživatele.
Scrie banca de start ca să vezi randamentul.|Enter your starting bankroll to see the return.|Inserisci il saldo iniziale per vedere il rendimento.|Escribe el saldo inicial para ver el rendimiento.|Gib dein Startguthaben ein, um die Rendite zu sehen.|Escreve o saldo inicial para ver o retorno.|Укажите начальный банк, чтобы увидеть доходность.|输入初始资金即可查看回报率。|Saisis le solde de départ pour voir le rendement.|Getiriyi görmek için başlangıç bakiyesini yaz.|Въведи началната банка, за да видиш доходността.|Zadej počáteční bank a uvidíš výnos.
Suma nu poate depăși câștigul posibil.|The amount cannot be more than the possible payout.|L'importo non può superare la vincita possibile.|El importe no puede superar la ganancia posible.|Der Betrag darf den möglichen Gewinn nicht übersteigen.|O valor não pode ultrapassar o ganho possível.|Сумма не может превышать возможный выигрыш.|金额不能超过可赢金额。|Le montant ne peut pas dépasser le gain possible.|Tutar olası kazancı aşamaz.|Сумата не може да надвишава възможната печалба.|Částka nemůže být vyšší než možná výhra.
Ai deja un portofoliu cu acest nume.|You already have a portfolio with this name.|Hai già un portafoglio con questo nome.|Ya tienes una cartera con este nombre.|Du hast schon ein Portfolio mit diesem Namen.|Já tens uma carteira com este nome.|У вас уже есть портфель с таким названием.|你已经有一个同名的投资组合。|Tu as déjà un portefeuille à ce nom.|Bu adda bir portföyün zaten var.|Вече имаш портфолио с това име.|Portfolio s tímto názvem už máš.
randament, din {} la început|return, from {} at the start|rendimento, da {} iniziali|rendimiento, desde {} iniciales|Rendite, von {} zu Beginn|retorno, de {} no início|доходность, от {} в начале|回报率，起始 {}|rendement, à partir de {} au départ|getiri, başlangıç {}|доходност, от {} в началото|výnos, z {} na začátku
în ultimele {} bilete decise, din {}|over the last {} settled tickets, of {}|negli ultimi {} biglietti decisi, su {}|en los últimos {} boletos resueltos, de {}|in den letzten {} entschiedenen Tickets, von {}|nos últimos {} bilhetes decididos, de {}|за последние {} сыгравших билетов, из {}|最近 {} 张已结算单，共 {} 张|sur les {} derniers tickets réglés, sur {}|son {} sonuçlanan kuponda, toplam {}|за последните {} приключени фиша, от {}|za posledních {} vyhodnocených tiketů, z {}
Bilete în așteptare|Pending tickets|Biglietti in attesa|Boletos pendientes|Offene Tickets|Bilhetes pendentes|Ожидающие билеты|待定投注单|Tickets en attente|Bekleyen kuponlar|Чакащи фишове|Čekající tikety
Încredere: {} din 5|Confidence: {} of 5|Fiducia: {} su 5|Confianza: {} de 5|Vertrauen: {} von 5|Confiança: {} de 5|Уверенность: {} из 5|信心：{} / 5|Confiance : {} sur 5|Güven: {} / 5|Увереност: {} от 5|Důvěra: {} z 5
și încă {} în așteptare|and {} more pending|e altri {} in attesa|y {} más pendientes|und {} weitere offen|e mais {} pendentes|и ещё {} в ожидании|另有 {} 张待定|et {} autres en attente|ve {} bekleyen daha|и още {} чакащи|a dalších {} čekajících
Portofoliu|Portfolio|Portafoglio|Cartera|Portfolio|Carteira|Портфель|投资组合|Portefeuille|Portföy|Портфолио|Portfolio
Cota totală|Total odds|Quota totale|Cuota total|Gesamtquote|Odd total|Общий коэффициент|总赔率|Cote totale|Toplam oran|Общ коефициент|Celkový kurz
Laborator|Lab|Laboratorio|Laboratorio|Labor|Laboratório|Лаборатория|实验室|Labo|Laboratuvar|Лаборатория|Laboratoř
Simulator|Simulator|Simulatore|Simulador|Simulator|Simulador|Симулятор|模拟器|Simulateur|Simülatör|Симулатор|Simulátor
Laboratorul de meciuri|Match lab|Laboratorio delle partite|Laboratorio de partidos|Das Spiellabor|Laboratório de jogos|Лаборатория матчей|比赛实验室|Le labo des matchs|Maç laboratuvarı|Лаборатория за мачове|Laboratoř zápasů
Calculează șansele unui meci din goluri și formă, apoi le compară cu cotele tale.|Works out a match's chances from goals and form, then compares them with your odds.|Calcola le probabilità di una partita da gol e forma, poi le confronta con le tue quote.|Calcula las probabilidades de un partido con goles y forma, y las compara con tus cuotas.|Berechnet die Chancen eines Spiels aus Toren und Form und vergleicht sie mit deinen Quoten.|Calcula as hipóteses de um jogo a partir de golos e forma e compara-as com as tuas odds.|Рассчитывает шансы матча по голам и форме и сравнивает их с твоими коэффициентами.|根据进球和状态计算比赛概率，再与您的赔率比较。|Calcule les chances d'un match d'après les buts et la forme, puis les compare à tes cotes.|Goller ve formdan maçın şansını hesaplar, sonra oranlarınla karşılaştırır.|Изчислява шансовете на мач от головете и формата и ги сравнява с твоите коефициенти.|Spočítá šance zápasu z gólů a formy a porovná je s tvými kurzy.
Șanse pentru 1X2, goluri și ambele marchează|Chances for 1X2, goals and both teams to score|Probabilità per 1X2, gol ed entrambe segnano|Probabilidades de 1X2, goles y ambos marcan|Chancen für 1X2, Tore und beide treffen|Hipóteses para 1X2, golos e ambas marcam|Шансы на 1X2, голы и обе забьют|1X2、进球数和双方进球的概率|Chances pour 1X2, buts et les deux équipes marquent|1X2, gol ve karşılıklı gol şansları|Шансове за 1X2, голове и двата отбора бележат|Šance na 1X2, góly a oba týmy skórují
Zece mii de simulări pentru fiecare meci|Ten thousand simulations for every match|Diecimila simulazioni per ogni partita|Diez mil simulaciones por partido|Zehntausend Simulationen pro Spiel|Dez mil simulações por jogo|Десять тысяч симуляций каждого матча|每场比赛模拟一万次|Dix mille simulations par match|Her maç için on bin simülasyon|Десет хиляди симулации за всеки мач|Deset tisíc simulací každého zápasu
Cotele care plătesc mai mult decât riscul|The odds that pay more than the risk|Le quote che pagano più del rischio|Las cuotas que pagan más que el riesgo|Quoten, die mehr zahlen als das Risiko|As odds que pagam mais do que o risco|Коэффициенты, которые платят больше риска|回报高于风险的赔率|Les cotes qui paient plus que le risque|Riskten fazlasını ödeyen oranlar|Коефициентите, които плащат повече от риска|Kurzy, které platí víc než riziko
Simulatorul de meci|Match simulator|Il simulatore di partita|El simulador de partidos|Der Spielsimulator|O simulador de jogo|Симулятор матча|比赛模拟器|Le simulateur de match|Maç simülatörü|Симулатор на мач|Simulátor zápasu
Joacă meciul minut cu minut, din puterea celor două echipe.|Plays the match minute by minute, from the strength of the two teams.|Gioca la partita minuto per minuto, dalla forza delle due squadre.|Juega el partido minuto a minuto, según la fuerza de los dos equipos.|Spielt das Match Minute für Minute, nach der Stärke beider Teams.|Joga o jogo minuto a minuto, pela força das duas equipas.|Разыгрывает матч минута за минутой по силе двух команд.|根据两队实力逐分钟模拟比赛。|Joue le match minute par minute, selon la force des deux équipes.|Maçı iki takımın gücüne göre dakika dakika oynar.|Играе мача минута по минута според силата на двата отбора.|Hraje zápas minutu po minutě podle síly obou týmů.
Atacul, apărarea și disciplina fiecărei echipe|Attack, defence and discipline for each team|Attacco, difesa e disciplina di ogni squadra|Ataque, defensa y disciplina de cada equipo|Angriff, Abwehr und Disziplin beider Teams|Ataque, defesa e disciplina de cada equipa|Атака, защита и дисциплина каждой команды|每队的进攻、防守和纪律|Attaque, défense et discipline de chaque équipe|Her takımın hücumu, savunması ve disiplini|Атака, защита и дисциплина на всеки отбор|Útok, obrana a disciplína každého týmu
Reprize, goluri, cornere și cartonașe|Halves, goals, corners and cards|Tempi, gol, calci d'angolo e cartellini|Partes, goles, córners y tarjetas|Halbzeiten, Tore, Ecken und Karten|Partes, golos, cantos e cartões|Таймы, голы, угловые и карточки|半场、进球、角球和牌|Mi-temps, buts, corners et cartons|Devreler, goller, kornerler ve kartlar|Полувремена, голове, корнери и картони|Poločasy, góly, rohy a karty
Raport cu șanse și cote la final|A report with chances and odds at the end|Un rapporto finale con probabilità e quote|Un informe final con probabilidades y cuotas|Am Ende ein Bericht mit Chancen und Quoten|Um relatório final com hipóteses e odds|Отчёт с шансами и коэффициентами в конце|赛后概率与赔率报告|Un rapport final avec chances et cotes|Sonunda şans ve oran raporu|Отчет с шансове и коефициенти накрая|Na konci zpráva se šancemi a kurzy
Activează Premium|Activate Premium|Attiva Premium|Activar Premium|Premium aktivieren|Ativar Premium|Активировать Premium|开通 Premium|Activer Premium|Premium'u etkinleştir|Активирай Premium|Aktivovat Premium
{} pe lună, îl oprești oricând din Google Play.|{} a month, cancel anytime in Google Play.|{} al mese, lo disattivi quando vuoi da Google Play.|{} al mes, lo cancelas cuando quieras en Google Play.|{} im Monat, jederzeit in Google Play kündbar.|{} por mês, cancelas quando quiseres no Google Play.|{} в месяц, отменить можно в любой момент в Google Play.|每月 {}，可随时在 Google Play 取消。|{} par mois, tu l'arrêtes quand tu veux dans Google Play.|Ayda {}, istediğin zaman Google Play'den durdurursun.|{} на месец, спираш го по всяко време от Google Play.|{} měsíčně, kdykoli zrušíš v Google Play.
Stadionul tău|Your stadium|Il tuo stadio|Tu estadio|Dein Stadion|O teu estádio|Твой стадион|你的球场|Ton stade|Stadyumun|Твоят стадион|Tvůj stadion
Lumina|Lighting|Luce|Luz|Licht|Luz|Свет|灯光|Lumière|Işık|Светлина|Osvětlení
Nocturnă|Floodlight|Notturna|Nocturna|Flutlicht|Noturna|Ночной матч|夜场|Nocturne|Gece maçı|Нощен мач|Noční zápas
Aurie|Gold|Oro|Dorada|Gold|Dourada|Золотой|金色|Dorée|Altın|Златна|Zlaté
Smarald|Emerald|Smeraldo|Esmeralda|Smaragd|Esmeralda|Изумруд|祖母绿|Émeraude|Zümrüt|Изумруд|Smaragd
Apus|Sunset|Tramonto|Atardecer|Abendrot|Pôr do sol|Закат|日落|Coucher de soleil|Gün batımı|Залез|Západ slunce
Violet|Violet|Viola|Violeta|Violett|Violeta|Фиолетовый|紫色|Violet|Mor|Виолетова|Fialová
Zăpadă|Snow|Neve|Nieve|Schnee|Neve|Снег|雪|Neige|Kar|Сняг|Sníh
Număr mai mic|Lower number|Numero più basso|Número menor|Kleinere Nummer|Número menor|Меньший номер|减小号码|Numéro plus petit|Daha küçük numara|По-малък номер|Nižší číslo
Număr mai mare|Higher number|Numero più alto|Número mayor|Größere Nummer|Número maior|Больший номер|增大号码|Numéro plus grand|Daha büyük numara|По-голям номер|Vyšší číslo
Câștigat|Won|Vinto|Ganado|Gewonnen|Ganho|Выиграл|赢|Gagné|Kazandı|Спечелен|Vyhráno
Retras|Cashed out|Incassato|Cobrado|Ausgezahlt|Resgatado|Кэшаут|提前兑现|Encaissé|Bozduruldu|Изтеглен|Vyplaceno
bilet simplu|single ticket|biglietto singolo|boleto simple|Einzelticket|bilhete simples|одиночный билет|单关|ticket simple|tekli kupon|единичен фиш|jednoduchý tiket
bilet combinat, {} selecții|accumulator, {} selections|multipla, {} selezioni|combinada, {} selecciones|Kombiticket, {} Tipps|múltipla, {} seleções|экспресс, событий: {}|串关，{} 项|combiné, {} sélections|kombine, {} seçim|комбиниран фиш, {} избора|akumulátor, {} výběrů
Nu ai bilete în așteptare.|You have no pending tickets.|Non hai biglietti in attesa.|No tienes boletos pendientes.|Du hast keine offenen Tickets.|Não tens bilhetes pendentes.|У вас нет ожидающих билетов.|您没有待定投注单。|Tu n'as aucun ticket en attente.|Bekleyen kuponun yok.|Нямаш чакащи фишове.|Nemáš žádné čekající tikety.
Primul tău bilet pornește graficul și statisticile.|Your first ticket starts the chart and the stats.|Il tuo primo biglietto avvia grafico e statistiche.|Tu primer boleto inicia el gráfico y las estadísticas.|Dein erstes Ticket startet Diagramm und Statistik.|O teu primeiro bilhete inicia o gráfico e as estatísticas.|Первый билет запустит график и статистику.|第一张投注单会启动图表和统计。|Ton premier ticket lance le graphique et les statistiques.|İlk kuponun grafiği ve istatistikleri başlatır.|Първият ти фиш стартира графиката и статистиките.|První tiket spustí graf a statistiky.
Adaugă un bilet|Add a ticket|Aggiungi un biglietto|Añadir un boleto|Ticket hinzufügen|Adicionar bilhete|Добавить билет|添加投注单|Ajouter un ticket|Kupon ekle|Добави фиш|Přidat tiket
Toate biletele|All tickets|Tutti i biglietti|Todos los boletos|Alle Tickets|Todos os bilhetes|Все билеты|全部投注单|Tous les tickets|Tüm kuponlar|Всички фишове|Všechny tikety
Nivel {}|Level {}|Livello {}|Nivel {}|Level {}|Nível {}|Уровень {}|等级 {}|Niveau {}|Seviye {}|Ниво {}|Úroveň {}
încă {} până la {}|{} more to {}|ancora {} fino a {}|faltan {} para {}|noch {} bis {}|faltam {} para {}|ещё {} до {}|还差 {} 到 {}|encore {} avant {}|{} için {} kaldı|още {} до {}|ještě {} do {}
Forma recentă|Recent form|Forma recente|Forma reciente|Aktuelle Form|Forma recente|Недавняя форма|近期状态|Forme récente|Son form|Скорошна форма|Nedávná forma
Vizitator|Guest|Ospite|Invitado|Gast|Visitante|Гость|访客|Invité|Misafir|Гост|Host
Biletele tale se salvează în contul tău și apar și pe telefon.|Your tickets are saved to your account and show up on your phone too.|I tuoi biglietti si salvano nel tuo account e compaiono anche sul telefono.|Tus boletos se guardan en tu cuenta y aparecen también en el teléfono.|Deine Tickets werden in deinem Konto gespeichert und erscheinen auch auf dem Handy.|Os teus bilhetes ficam na tua conta e aparecem também no telemóvel.|Билеты сохраняются в аккаунте и видны на телефоне.|投注单保存在您的账户中，手机上也能看到。|Tes tickets sont enregistrés sur ton compte et visibles sur ton téléphone.|Kuponların hesabına kaydedilir ve telefonunda da görünür.|Фишовете ти се пазят в профила и се виждат и на телефона.|Tikety se ukládají do účtu a vidíš je i v telefonu.
Sincronizat cu telefonul|Synced with your phone|Sincronizzato con il telefono|Sincronizado con el teléfono|Mit dem Handy synchronisiert|Sincronizado com o telemóvel|Синхронизировано с телефоном|已与手机同步|Synchronisé avec le téléphone|Telefonla senkronize|Синхронизирано с телефона|Synchronizováno s telefonem
Se sincronizează…|Syncing…|Sincronizzazione…|Sincronizando…|Wird synchronisiert…|A sincronizar…|Синхронизация…|正在同步…|Synchronisation…|Senkronize ediliyor…|Синхронизиране…|Synchronizuje se…
Nesincronizat|Not synced|Non sincronizzato|Sin sincronizar|Nicht synchronisiert|Não sincronizado|Не синхронизировано|未同步|Non synchronisé|Senkronize değil|Несинхронизирано|Nesynchronizováno
Sincronizarea a eșuat, reîncerc|Sync failed, retrying|Sincronizzazione fallita, riprovo|Falló la sincronización, reintentando|Synchronisierung fehlgeschlagen, neuer Versuch|A sincronização falhou, a tentar de novo|Сбой синхронизации, повтор|同步失败，正在重试|Échec de la synchro, nouvel essai|Senkronizasyon başarısız, tekrar deneniyor|Неуспешна синхронизация, нов опит|Synchronizace selhala, zkouším znovu
Instalează pe calculator|Install on your computer|Installa sul computer|Instalar en el ordenador|Auf dem Computer installieren|Instalar no computador|Установить на компьютер|安装到电脑|Installer sur l'ordinateur|Bilgisayara yükle|Инсталирай на компютъра|Nainstalovat do počítače
Tricoul tău|Your shirt|La tua maglia|Tu camiseta|Dein Trikot|A tua camisola|Твоя футболка|你的球衣|Ton maillot|Forman|Твоята фланелка|Tvůj dres
Numărul de pe spate|Number on the back|Numero sulla schiena|Número en la espalda|Rückennummer|Número nas costas|Номер на спине|背号|Numéro au dos|Sırt numarası|Номер на гърба|Číslo na zádech
Albastru|Blue|Blu|Azul|Blau|Azul|Синий|蓝色|Bleu|Mavi|Синьо|Modrá
Roșu|Red|Rosso|Rojo|Rot|Vermelho|Красный|红色|Rouge|Kırmızı|Червено|Červená
Verde|Green|Verde|Verde|Grün|Verde|Зелёный|绿色|Vert|Yeşil|Зелено|Zelená
Galben|Yellow|Giallo|Amarillo|Gelb|Amarelo|Жёлтый|黄色|Jaune|Sarı|Жълто|Žlutá
Turcoaz|Turquoise|Turchese|Turquesa|Türkis|Turquesa|Бирюзовый|青绿色|Turquoise|Turkuaz|Тюркоаз|Tyrkysová
Alb|White|Bianco|Blanco|Weiß|Branco|Белый|白色|Blanc|Beyaz|Бяло|Bílá
Negru|Black|Nero|Negro|Schwarz|Preto|Чёрный|黑色|Noir|Siyah|Черно|Černá
Culoarea tricoului|Shirt colour|Colore della maglia|Color de la camiseta|Trikotfarbe|Cor da camisola|Цвет футболки|球衣颜色|Couleur du maillot|Forma rengi|Цвят на фланелката|Barva dresu
Nivelul meu|My level|Il mio livello|Mi nivel|Mein Level|O meu nível|Мой уровень|我的等级|Mon niveau|Seviyem|Моето ниво|Moje úroveň
Vremea pe stadion|Stadium weather|Meteo allo stadio|Tiempo en el estadio|Wetter im Stadion|Tempo no estádio|Погода на стадионе|球场天气|Météo du stade|Stadyum havası|Времето на стадиона|Počasí na stadionu
Senin|Clear|Sereno|Despejado|Klar|Limpo|Ясно|晴朗|Dégagé|Açık|Ясно|Jasno
Ploaie|Rain|Pioggia|Lluvia|Regen|Chuva|Дождь|雨|Pluie|Yağmur|Дъжд|Déšť
Petale|Petals|Petali|Pétalos|Blüten|Pétalas|Лепестки|花瓣|Pétales|Yapraklar|Венчелистчета|Okvětní lístky
Șterge biletul|Delete ticket|Elimina biglietto|Eliminar boleto|Ticket löschen|Eliminar bilhete|Удалить билет|删除投注单|Supprimer le ticket|Kuponu sil|Изтрий фиша|Smazat tiket
Distribuie biletul|Share ticket|Condividi biglietto|Compartir boleto|Ticket teilen|Partilhar bilhete|Поделиться билетом|分享投注单|Partager le ticket|Kuponu paylaş|Сподели фиша|Sdílet tiket
Readu în așteptare|Set back to pending|Riporta in attesa|Volver a pendiente|Wieder auf offen setzen|Voltar a pendente|Вернуть в ожидание|恢复为待定|Remettre en attente|Beklemeye al|Върни в чакащи|Vrátit mezi čekající
Poza biletului|Ticket photo|Foto del biglietto|Foto del boleto|Ticketfoto|Foto do bilhete|Фото билета|投注单照片|Photo du ticket|Kupon fotoğrafı|Снимка на фиша|Fotka tiketu
Încredere|Confidence|Fiducia|Confianza|Vertrauen|Confiança|Уверенность|信心|Confiance|Güven|Увереност|Důvěra
Miză|Stake|Puntata|Apuesta|Einsatz|Aposta|Ставка|投注额|Mise|Bahis|Залог|Vklad
Câștig posibil|Possible payout|Vincita possibile|Ganancia posible|Möglicher Gewinn|Ganho possível|Возможный выигрыш|可能奖金|Gain possible|Olası kazanç|Възможна печалба|Možná výhra
Încasat|Received|Incassato|Cobrado|Erhalten|Recebido|Получено|已收|Encaissé|Alınan|Получено|Získáno
Bancă|Bankroll|Cassa|Banca|Bankroll|Banca|Банк|资金|Bankroll|Kasa|Банка|Bankroll
Banca de start|Starting bankroll|Cassa iniziale|Banca inicial|Startkapital|Banca inicial|Начальный банк|起始资金|Bankroll de départ|Başlangıç kasası|Начална банка|Počáteční bankroll
maxim|high|massimo|máximo|Höchststand|máximo|максимум|最高|maximum|en yüksek|максимум|maximum
minim|low|minimo|mínimo|Tiefststand|mínimo|минимум|最低|minimum|en düşük|минимум|minimum
Început|Start|Inizio|Inicio|Beginn|Início|Начало|起点|Début|Başlangıç|Начало|Začátek
Trage ca să rotești graficul|Drag to rotate the chart|Trascina per ruotare il grafico|Arrastra para girar el gráfico|Ziehen, um das Diagramm zu drehen|Arrasta para rodar o gráfico|Потяните, чтобы повернуть график|拖动可旋转图表|Fais glisser pour tourner le graphique|Grafiği döndürmek için sürükle|Плъзни, за да завъртиш графиката|Tažením graf otočíš
Toate sporturile|All sports|Tutti gli sport|Todos los deportes|Alle Sportarten|Todos os desportos|Все виды спорта|所有运动|Tous les sports|Tüm sporlar|Всички спортове|Všechny sporty
Câștigate|Won|Vinti|Ganados|Gewonnen|Ganhos|Выигранные|已赢|Gagnés|Kazanan|Спечелени|Vyhrané
Pierdute|Lost|Persi|Perdidos|Verloren|Perdidos|Проигранные|已输|Perdus|Kaybeden|Загубени|Prohrané
Cât ai încasat?|How much did you receive?|Quanto hai incassato?|¿Cuánto has cobrado?|Wie viel hast du erhalten?|Quanto recebeste?|Сколько получено?|您收到多少？|Combien as-tu encaissé ?|Ne kadar aldın?|Колко получи?|Kolik ti vyplatili?
Miză {}, câștig posibil {}|Stake {}, possible payout {}|Puntata {}, vincita possibile {}|Apuesta {}, ganancia posible {}|Einsatz {}, möglicher Gewinn {}|Aposta {}, ganho possível {}|Ставка {}, возможный выигрыш {}|投注额 {}，可能奖金 {}|Mise {}, gain possible {}|Bahis {}, olası kazanç {}|Залог {}, възможна печалба {}|Vklad {}, možná výhra {}
Suma încasată|Amount received|Importo incassato|Importe cobrado|Erhaltener Betrag|Valor recebido|Полученная сумма|收到的金额|Montant encaissé|Alınan tutar|Получена сума|Vyplacená částka
Închide biletul|Close the ticket|Chiudi il biglietto|Cerrar el boleto|Ticket abschließen|Fechar o bilhete|Закрыть билет|结算投注单|Clôturer le ticket|Kuponu kapat|Затвори фиша|Uzavřít tiket
Scrie o sumă mai mare decât zero.|Enter an amount above zero.|Inserisci un importo maggiore di zero.|Escribe un importe mayor que cero.|Gib einen Betrag über null ein.|Escreve um valor acima de zero.|Введите сумму больше нуля.|请输入大于零的金额。|Saisis un montant supérieur à zéro.|Sıfırdan büyük bir tutar gir.|Въведи сума над нула.|Zadej částku větší než nula.
Retragi profitul?|Withdraw the profit?|Prelevare il profitto?|¿Retirar el beneficio?|Gewinn abheben?|Retirar o lucro?|Вывести прибыль?|提取利润？|Retirer le profit ?|Kâr çekilsin mi?|Изтегляне на печалбата?|Vybrat zisk?
Profitul afișat pornește din nou de la zero, iar banca de start devine 0. Biletele rămân în istoric.|The displayed profit starts again from zero and the starting bankroll becomes 0. Your tickets stay in the history.|Il profitto mostrato riparte da zero e la cassa iniziale diventa 0. I biglietti restano nello storico.|El beneficio mostrado vuelve a empezar de cero y la banca inicial pasa a 0. Los boletos siguen en el historial.|Der angezeigte Gewinn beginnt wieder bei null und das Startkapital wird 0. Deine Tickets bleiben im Verlauf.|O lucro mostrado recomeça do zero e a banca inicial passa a 0. Os bilhetes ficam no histórico.|Показанная прибыль начнётся с нуля, а начальный банк станет 0. Билеты останутся в истории.|显示的利润将从零重新开始，起始资金变为 0。投注单保留在历史记录中。|Le profit affiché repart de zéro et la bankroll de départ passe à 0. Tes tickets restent dans l'historique.|Gösterilen kâr sıfırdan başlar ve başlangıç kasası 0 olur. Kuponların geçmişte kalır.|Показаната печалба започва отново от нула, а началната банка става 0. Фишовете остават в историята.|Zobrazený zisk začne znovu od nuly a počáteční bankroll bude 0. Tikety zůstanou v historii.
Retrage|Withdraw|Preleva|Retirar|Abheben|Retirar|Вывести|提取|Retirer|Çek|Изтегли|Vybrat
Portofoliu nou|New portfolio|Nuovo portafoglio|Nueva cartera|Neues Portfolio|Nova carteira|Новый портфель|新投资组合|Nouveau portefeuille|Yeni portföy|Ново портфолио|Nové portfolio
Numele portofoliului|Portfolio name|Nome del portafoglio|Nombre de la cartera|Name des Portfolios|Nome da carteira|Название портфеля|投资组合名称|Nom du portefeuille|Portföy adı|Име на портфолиото|Název portfolia
Creează|Create|Crea|Crear|Erstellen|Criar|Создать|创建|Créer|Oluştur|Създай|Vytvořit
Dă-i un nume portofoliului.|Give the portfolio a name.|Dai un nome al portafoglio.|Ponle un nombre a la cartera.|Gib dem Portfolio einen Namen.|Dá um nome à carteira.|Дайте портфелю название.|请为投资组合命名。|Donne un nom au portefeuille.|Portföye bir ad ver.|Дай име на портфолиото.|Pojmenuj portfolio.
Conectează-te și continui exact de unde ai rămas.|Sign in and pick up exactly where you left off.|Accedi e riprendi esattamente da dove eri.|Inicia sesión y sigue justo donde lo dejaste.|Melde dich an und mach genau dort weiter, wo du warst.|Entra e continua exatamente onde estavas.|Войдите и продолжите с того же места.|登录后即可从刚才的位置继续。|Connecte-toi et reprends exactement où tu en étais.|Giriş yap ve kaldığın yerden devam et.|Влез и продължи точно оттам, където спря.|Přihlas se a pokračuj přesně tam, kde jsi skončil(a).
Același cont pe telefon|Same account on your phone|Stesso account sul telefono|La misma cuenta en el móvil|Dasselbe Konto auf dem Handy|A mesma conta no telemóvel|Тот же аккаунт на телефоне|手机上同一账户|Le même compte sur ton téléphone|Telefonunda aynı hesap|Същият акаунт на телефона|Stejný účet v telefonu
Profit {} din {}|Profit {} of {}|Profitto {} su {}|Beneficio {} de {}|Gewinn {} von {}|Lucro {} de {}|Прибыль {} из {}|利润 {} / {}|Profit {} sur {}|Kâr {} / {}|Печалба {} от {}|Zisk {} z {}
Se deconectează…|Signing out…|Disconnessione…|Cerrando sesión…|Abmeldung…|A terminar sessão…|Выход…|正在退出…|Déconnexion…|Çıkış yapılıyor…|Излизане…|Odhlašování…`;
  var D = window.I18N_DATA = window.I18N_DATA || [];
  /* ── etichetele aplicației care aveau engleză în varianta română sau un nume neclar: vechi → nou (ro), nou (en) ── */
  var SCHIMB = {
    'ACTIVITY INSIGHTS': ['Activitate', 'Activity'],
    '🔗 SHARE TICKET': ['Distribuie biletul', 'Share ticket'], 'Upload from phone': ['Încarcă o poză', 'Upload a photo'],
    '🎯 DAILY MISSIONS': ['Misiunile zilei', 'Daily missions'], 'Deep Analysis': ['Analiză atentă'], 'Risk Taker': ['Curajosul'], 'Sniper Shot': ['Lovitura precisă'], 'Influencer': ['Vocea tribunei'],
    'Mo': ['Lu'], 'Tu': ['Ma'], 'We': ['Mi'], 'Th': ['Jo'], 'Fr': ['Vi'], 'Sa': ['Sâ'], 'Su': ['Du'], 'ACASĂ': ['Acasă'], 'FEED': ['Noutăți', 'Feed'], 'VS': ['vs', 'vs'],
    '🔥 HOT STREAK': ['Serie de câștiguri', 'Hot streak'], '❄️ COLD STREAK': ['Serie de pierderi', 'Cold streak'], 'COLD STREAK!': ['Serie de pierderi'], 'WIN STREAK!': ['Serie de câștiguri'], 'LOSS STREAK!': ['Serie de pierderi'], 'Win Streak': ['Serie de câștiguri']
  };
  var unde = new Map(); D.forEach(function (r, i) { r.forEach(function (t) { if (t && !unde.has(t)) unde.set(t, i); }); });
  Object.keys(SCHIMB).forEach(function (k) { var i = D.findIndex(function (r) { return r[1] === k; }), n = SCHIMB[k]; if (i < 0) i = unde.get(k); if (i === undefined) return; var r = D[i]; r[12] = r[0]; r[13] = r[1]; r[0] = n[0]; if (n[1]) r[1] = n[1]; });
  /* explicația formei recente: pe web arată ultimele 5 bilete, cu C și P în română */
  D.forEach(function (r) {
    if (/Ultimele 3 bilete decise/.test(r[0])) { r[12] = r[0]; for (var i = 0; i < 12; i++) if (r[i]) r[i] = r[i].replace('3', '5'); }
    if (/W = câștigat, L = pierdut/.test(r[0])) { r[12] = r[0]; r[0] = r[0].replace('W = câștigat, L = pierdut', 'C = câștigat, P = pierdut'); }
    if (/^W W L /.test(r[0])) { r[12] = r[0]; r[0] = r[0].replace('W W L', 'C C P'); }
  });
  NOI.trim().split('\n').forEach(function (l) { D.push(l.split('|')); });
  /* cuvintele la fel în română și în altă limbă („Simulator”): sunt deja traduse, nu au ce căuta la traducerea automată */
  var LIMBI = ['ro', 'en', 'it', 'es', 'de', 'pt', 'ru', 'zh', 'fr', 'tr', 'bg', 'cs'], acelasi = new Set();
  D.forEach(function (r) { for (var i = 1; i < 12; i++) if (r[i] && r[i] === r[0]) acelasi.add(LIMBI[i] + '\u0001' + r[0]); });
  window.rgAcelasi = function (text, lb) { return acelasi.has(lb + '\u0001' + String(text).trim()); };
  /* rânduri scurte, doar unde aplicația amestecă limbile: română și engleză, apoi textul vechi după coloana 12 */
  var SCURT = [
    ['Profit net', 'Net profit', 'PROFIT STREAM'], ['Aici apare evoluția profitului, după primul bilet decis.', 'Your profit line appears here after the first settled ticket.', 'AWAITING DATA · NO SETTLED BETS'],
    ['Randament față de bancă', 'Return on bankroll', 'ROI (RETURN ON INV.)', 'ROI (RETURN ON INV)'], ['Randament pe miză', 'Yield on stakes', 'YIELD (RANDAMENT)'], ['Total mizat', 'Total staked', 'TOTAL MIZAT'], ['Cea mai mare scădere', 'Biggest drop', 'MAX DRAWDOWN'],
    ['Profilul tău', 'Your profile', 'ELITE PROFILE'], ['Despre tine', 'About you', 'BIO STATUS'], ['Rată de câștig', 'Win rate', 'WIN RATE'], ['Nivel', 'Level', 'LVL'],
    ['Zile la rând: {}', 'Days in a row: {}', '🔥 SERIE DE LOGARE: {} ZILE', '🔥 LOGIN STREAK: {} DAYS'], ['Misiune îndeplinită: {}', 'Mission complete: {}', 'MISSION COMPLETE: {}'], ['Retrage profitul', 'Withdraw profit', 'CASHOUT (RESETARE)', 'CASHOUT (RESET)'],
    ['Biletele mele', 'My tickets', 'BILETELE MELE'], ['Bilet nou', 'New ticket', '📋 ADAUGĂ BILET NOU'], ['Forma ultimelor 5 bilete', 'Form over the last 5 tickets', 'PERFORMANȚĂ (ULTIMELE 5)'], ['Istoric', 'History', 'BILETE ACTIVE & ISTORIC', 'ACTIV & ISTORIC'],
    ['Repriza 1', 'First half', '▶ RULEAZĂ REPRIZA 1'], ['Repriza 2', 'Second half', '▶ RULEAZĂ REPRIZA 2'],
    ['Goluri așteptate (xG)', 'Expected goals (xG)', 'xG (EXPECTED GOALS)'], ['Media de goluri a ligii', 'League goal average', 'Avg. Goluri Ligă'], ['Avantajul terenului', 'Home advantage', 'Avantaj Teren'], ['Corecția Dixon-Coles', 'Dixon-Coles correction', 'ρ Dixon-Coles'],
    ['Dispersia golurilor', 'Goal dispersion', 'Dispersie NB'], ['Binomial negativ', 'Negative binomial', 'Neg. Binomial'], ['Ambele marchează', 'Both teams score', 'BTTS (GG)'], ['Rulează simularea', 'Run the simulation', '🚀 RULEAZĂ SIMULAREA (10.000 iterații)', 'RULEAZĂ SIMULAREA (10.000 iterații)'],
    ['Contul tău gratuit', 'Your free account', 'CONTUL TĂU · FREE'], ['Ce deblochează Premium', 'What Premium unlocks', 'CE DEBLOCHEZI CU PRO'], ['Contul tău în cifre', 'Your account in numbers', 'INDICATORI CONT'], ['Ce spun biletele tale', 'What your tickets say', 'PRO INSIGHTS'], ['Laborator și Simulator', 'Lab and Simulator', 'LABORATOR · SIMULATOR'],
    ['Gratuit sau Premium', 'Free or Premium', 'FREE VS PRO'], ['Gratuit', 'Free', 'FREE'], ['Rămase în contul gratuit', 'Left on the free account', 'Rămase în Free'], ['Se deschide cu Premium', 'Unlocks with Premium', 'LABORATOR PRO', 'SIMULATOR PRO'], ['Activitatea din ultimele 12 săptămâni', 'Activity over the last 12 weeks', 'HARTĂ DE ACTIVITATE'], ['Randament pe miză', 'Yield on stakes', 'YIELD'],
    ['Forma ultimelor 5 meciuri', 'Form, last 5 matches', 'FORMĂ RECENTĂ (VECHI→NOU)'], ['Goluri în ultimele 5 meciuri', 'Goals in the last 5 matches', 'GOLURI REALE (ULT. 5 MECIURI)'], ['Cotele casei de pariuri', 'Bookmaker odds', 'COTE BOOKMAKER (PENTRU EV)'],
    ['Gata de start', 'Ready to kick off', 'Așteptare Calibrare...'], ['Adaugă prieten', 'Add friend', '+ PRIETEN'], ['Niciun prieten încă. Caută un parior și apasă „Adaugă prieten”.', 'No friends yet. Search for a bettor and tap “Add friend”.', 'Niciun prieten încă. Caută un parior mai jos și apasă „+ PRIETEN”.'],
    ['Conectat', 'Connected', 'Cloud conectat'], ['1 zi la rând', '1 day in a row', '1 zile la rând'], ['Analizează 3 meciuri în Laborator', 'Analyse 3 matches in the Lab', 'Analizează 3 meciuri în LAB'],
    ['Eficiența atacului și modelul', 'Attack efficiency and the model', 'xG EFICIENȚĂ & PARAMETRI'], ['Eficiență în atac:', 'Attack efficiency:', 'xG Eficiență:'], ['10.000 de simulări', '10,000 simulations', '10.000 iter. MC'],
    ['Pronostic (ex: X2)', 'Pick (e.g. X2)', 'Pronostic (ex: 1, X, 2, Over 2.5...)'], ['Cota totală', 'Total odds', 'Cotă Totală'], ['Câștig posibil', 'Possible payout', 'Câștig Potențial'], ['Distribuie biletul', 'Share ticket', 'SHARE BILET', 'Share bilet', '📤 SHARE BILET'],
    ['Peste 1.5', 'Over 1.5', 'Over 1.5'], ['Peste 3.5', 'Over 3.5', 'Over 3.5'], ['Nu marchează ambele', 'Not both score', 'NG (No GG)'], ['Ambele marchează', 'Both teams score', 'BTTS'],
    ['Avantaj {}', 'Edge {}', '▲ Edge {}'], ['Dezavantaj {}', 'Edge {}', '▼ Edge {}'], ['Model {}, simulare {}', 'Model {}, simulation {}', 'Model {} · MC {}'], ['Model {}, simulare {}, cota corectă', 'Model {}, simulation {}, fair odds', 'Model {} · MC {} · Cotă fair'],
    ['Marja casei e {}%. Avantajul e calculat fără ea.', 'The bookmaker margin is {}%. The edge is worked out without it.', 'Marja pieței: {}% · Edge calculat față de probabilitățile implicite FĂRĂ marjă'],
    ['Sus e șansa din model, jos cea din 10.000 de simulări.', 'Top: the chance from the model. Bottom: from 10,000 simulations.', 'Sus: Probabilitate model · Jos: Monte Carlo 10k'],
    ['Scorurile cele mai probabile', 'Most likely scores', 'MATRICE SCORURI (TOP PROBABILITĂȚI)', 'MATRICE SCORURI (Top Probabilități)'], ['Goluri în meci', 'Goals in the match', 'DISTRIBUȚIE GOLURI (MONTE CARLO)', 'DISTRIBUȚIE GOLURI (Monte Carlo)']
  ];
  SCURT.forEach(function (s) {
    var vechi = s.slice(2), i = vechi.map(function (v) { return unde.get(v); }).find(function (x) { return x !== undefined; }), r = i === undefined ? [] : D[i].slice();
    r[0] = s[0]; r[1] = s[1]; for (var k = 2; k < 12; k++) if (!r[k]) r[k] = '';
    D.unshift(r.slice(0, 12).concat(vechi));
  });
  /* dicționarul pe chei din script.js (t('…')), aceleași etichete */
  try {
    var T = translations;
    [['net_profit', 'Profit net', 'Net profit'], ['win_rate', 'Rată de câștig', 'Win rate'], ['bh_roi', 'Randament față de bancă', 'Return on bankroll'], ['bh_yield', 'Randament pe miză', 'Yield on stakes'], ['bh_staked', 'Total mizat', 'Total staked'], ['bh_drawdown', 'Cea mai mare scădere', 'Biggest drop'],
      ['recent_form', 'Forma recentă', 'Recent form'], ['start_bal', 'Banca de start', 'Starting bankroll'], ['total_tickets', 'Total bilete', 'Total tickets'], ['active_hist', 'Istoric', 'History'], ['calendar_title', 'Calendarul profitului', 'Profit calendar'], ['sport_stats_title', 'Profit pe sporturi', 'Profit by sport'],
      ['income_calc', 'Profit pe o perioadă', 'Profit over a period'], ['cashout_reset', 'Retrage profitul', 'Withdraw profit'], ['target_goal', 'Obiectiv', 'Goal']].forEach(function (x) { if (T.ro) T.ro[x[0]] = x[1]; if (T.en) T.en[x[0]] = x[2]; });
  } catch (e) {}

  /* ── MAJUSCULE → propoziție ── */
  var PASTR = 'ROI|EV|XP|RON|EUR|USD|GBP|DSS|AI|HT|FT|GG|NG|1X2|1X|X2|12|VS|RGDBET|KELLY|POISSON|MONTE|CARLO|ELO|PDF|JSON|GDPR|ONJN|UEFA|FIFA|ATP|WTA|NBA|LNBM|R1|R2|PRO|PREMIUM|GOOGLE|PLAY|ANDROID|FACEBOOK|INSTAGRAM|TIKTOK|WHATSAPP|CSV|ID|OK|URL|TV|II|III|IV|HD|QR|REF'.split('|');
  var FORMA = { RGDBET: 'rGdbet', KELLY: 'Kelly', POISSON: 'Poisson', MONTE: 'Monte', CARLO: 'Carlo', ELO: 'Elo', VS: 'vs', PRO: 'Premium', PREMIUM: 'Premium', GOOGLE: 'Google', PLAY: 'Play', ANDROID: 'Android', FACEBOOK: 'Facebook', INSTAGRAM: 'Instagram', TIKTOK: 'TikTok', WHATSAPP: 'WhatsApp' };
  var pas = {}; PASTR.forEach(function (p) { pas[p] = FORMA[p] || p; });
  /* ce scriu oamenii rămâne cum au scris: nume, postări, mesaje, meciuri, ligi, bio */
  var AL_LOR = '[data-text-liber],.top-username,#topUsername,.prof-username,.soc-post-text,.soc-post-body,.soc-ev-match,.soc-ev-market,.msg-bubble,.msg-text,.msg-bubble-fb,.bio-text,.pv-name,.soc-post-author,.chat-name,.logo-text,.logo-main,.sb-logo,.soc-ticket-id,.rg-bilet .meci,.event-item,#portfolioSelect,option,.fs-badge,svg,.cf-nota';
  var FARA_EMOJI = /^(?:[\p{Extended_Pictographic}\uFE0F\u200D➕➖▶⏸↺✕]+\s+)+(?=[\p{L}\p{N}])/u;
  var mem = new Map();
  function limba() { try { return currentLang; } catch (e) { return 'ro'; } }
  function propozitie(s, lb) {
    if (!/\p{Lu}{2}/u.test(s) || /\p{Ll}/u.test(s.replace(/rGdbet|x(?=\d)|(?<=\d)x/g, ''))) return s;       // are deja litere mici: e scris cum trebuie
    var loc = lb === 'tr' ? 'tr' : undefined, prima = true;
    return s.replace(/[\p{L}\p{N}][\p{L}\p{N}'’.]*/gu, function (w, la) {
      var k = w.replace(/\.$/, ''), p = pas[k]; if (p) { prima = false; return p + (w === k ? '' : '.'); }
      if (/^[A-Z]$/.test(w) && (w !== 'A' || /^ \(/.test(s.slice(la + 1)))) { prima = false; return w; }          // „Echipa A (acasă)”
      if (/^\d/.test(w)) return w.length > 4 ? w : w.toLocaleLowerCase(loc);
      var j = w.toLocaleLowerCase(loc); if (prima || (lb === 'de' && w.length > 3)) j = j.charAt(0).toLocaleUpperCase(loc) + j.slice(1); prima = false; return j;
    });
  }
  window.rgCase = function (txt, el) {
    if (!txt) return txt; var lb = limba(), are = el && el.closest;
    if (are && lb !== 'en' && lb !== 'zh' && /\d\.\d/.test(txt) && el.closest('#sim-results,#dss_report,#sportChart3d,#totalOddsBar,#rg-up')) txt = txt.replace(/(\d)\.(\d{1,2})(?![\d])/g, '$1,$2');      // zecimalele, ca în limba aleasă
    if (!/\p{L}/u.test(txt) || are && el.closest(AL_LOR)) return txt;
    if (are && txt.indexOf('Pro') >= 0 && el.closest('#rg-up')) txt = txt.replace(/\bPro\b/g, 'Premium');
    if (txt.indexOf('Rgdbet') >= 0) txt = txt.replace(/Rgdbet/g, 'rGdbet');
    if (txt.length > 160) return txt.replace(/^(\s*)[\p{Extended_Pictographic}\uFE0F\u200D]+\s+/u, '$1');
    var k = lb + txt, r = mem.get(k); if (r !== undefined) return r;
    var a = /^\s*/.exec(txt)[0], z = /\s*$/.exec(txt)[0], m = txt.trim().replace(FARA_EMOJI, '');
    r = a + propozitie(m, lb) + z; if (mem.size > 4000) mem.clear(); mem.set(k, r); return r;
  };
})();

/* motion.js — tot ce se mișcă trece printr-o singură buclă: înclinarea cardurilor după mouse, lumina de pe sticlă și scena 3D.
   • poziția cardului se citește o dată, la intrarea mouse-ului; în buclă se scriu doar transformări și nu se citește nimic din pagină
   • mișcarea se amortizează la fel la orice număr de cadre pe secundă
   • un card pornește abia după 60 ms de stat pe el, iar stratul lui rămâne pregătit (cel mult 12): a doua trecere nu mai redesenează nimic
   • în timpul derulării țintele revin la zero, iar un geam transparent oprește efectele de „atins” ale cardurilor care trec pe sub mouse
     (altfel fiecare card trecut s-ar redesena de două ori); primul gest al mouse-ului îl ridică
   • bucla se oprește singură când nu mai are ce mișca
   • „reduce motion”, ecranele tactile și efectele oprite din Profil dezactivează înclinarea */
(function () {
  'use strict';
  var subs = new Set(), raf = 0, last = 0, medie = .0167, incet = 0;
  function tick(t) {
    var dt = Math.min(.05, Math.max(.001, (t - last) / 1000)); last = t; raf = 0;
    if (dt < .05) medie += (dt - medie) * .04; if (medie > .0205 && t > incet) { incet = t + 30000; medie = .0167; }   // placa video nu ține pasul: 30 s de desen mai rar pentru fotbalist
    subs.forEach(function (f) { var r; try { r = f(dt, t); } catch (e) { r = false; console.error('[motion]', e); } if (r === false) subs.delete(f); });
    if (subs.size && !document.hidden) raf = requestAnimationFrame(tick);
  }
  function wake() { if (!raf && subs.size && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  document.addEventListener('visibilitychange', wake);
  var redus = matchMedia('(prefers-reduced-motion: reduce)'), fin = matchMedia('(hover: hover) and (pointer: fine)');
  var M = window.rgMotion = {
    /* f(dt) rulează la fiecare cadru până întoarce false; add întoarce funcția de dezabonare */
    add: function (f) { subs.add(f); wake(); return function () { subs.delete(f); }; },
    damp: function (a, b, k, dt) { return b + (a - b) * Math.exp(-k * dt); },
    get redus() { return redus.matches; },
    get activ() { return !redus.matches && fin.matches && localStorage.getItem('rgb_fx_level') !== 'off'; },
    get incet() { return performance.now() < incet; },
    get carduri() { return active.size; },   // câte carduri se înclină acum
    mouse: { x: 0, y: 0, el: null }, derulare: false
  };

  /* ── înclinarea cardurilor ── */
  var CARDURI = '.pc-wrap,.stat-card,.bh-cell,.target-card,.form-card:not(#add-ticket-card),.rg-bilet,.rg-rand,.soc-post-card,.lab-card,.prof-stat-card,.th-card,.badge-item,#cartela,.auth-card,.lab-sel-card,.gen-card,.msg-section,.prof-hero-modern,.pf2-card,.pf2-set,.pf2-tile,.sf-state,.rg-banner,.streak-bar,#stadionul-tau';
  var active = new Map(), strate = [], sus = null, vrea = null, tv = 0, luciu = null, derT = 0;
  function strat(c) {
    var i = strate.indexOf(c); if (i >= 0) strate.splice(i, 1); else c.classList.add('strat');
    strate.push(c); if (strate.length > 12) strate.shift().classList.remove('strat');
  }
  function lumina() {
    if (!luciu) { luciu = document.createElement('span'); luciu.className = 'luciu'; luciu.setAttribute('aria-hidden', 'true'); luciu.innerHTML = '<i></i>'; }
    return luciu;
  }
  function intra(c) {
    var s = active.get(c), r = c.getBoundingClientRect();
    if (!s) { s = { x: 0, y: 0, tx: 0, ty: 0, z: 0, st: c.style.transform }; active.set(c, s); strat(c); c.classList.add('in-miscare'); }
    s.l = r.left; s.t = r.top; s.w = r.width; s.h = r.height; s.tz = 1;
    s.max = Math.max(1.4, Math.min(6.5, 1500 / Math.max(r.width, r.height))); s.lx = s.w / 2; s.ly = s.h / 2;
    s.L = lumina(); if (s.L.parentNode !== c) c.appendChild(s.L);
    M.add(misca);
  }
  function iese(c) { var s = active.get(c); if (s) { s.tx = s.ty = s.tz = 0; M.add(misca); } }
  function misca(dt) {
    var m = M.mouse;
    active.forEach(function (s, c) {
      if (c === sus) { s.tx = Math.max(-.5, Math.min(.5, (m.x - s.l) / s.w - .5)); s.ty = Math.max(-.5, Math.min(.5, (m.y - s.t) / s.h - .5)); }
      s.x = M.damp(s.x, s.tx, 9, dt); s.y = M.damp(s.y, s.ty, 9, dt); s.z = M.damp(s.z, s.tz, 9, dt);
      var gata = !s.tz && Math.abs(s.x) + Math.abs(s.y) + s.z < .004, L = s.L.parentNode === c ? s.L : null;
      if (gata || !c.isConnected) { active.delete(c); c.style.transform = s.st || ''; c.classList.remove('in-miscare'); if (L) L.style.opacity = 0; return; }
      c.style.transform = 'perspective(1100px) rotateX(' + (-s.y * 2 * s.max).toFixed(3) + 'deg) rotateY(' + (s.x * 2 * s.max).toFixed(3) + 'deg) translate3d(0,' + (-2 * s.z).toFixed(2) + 'px,0)';
      if (L) {
        s.lx = M.damp(s.lx, (s.x + .5) * s.w, 14, dt); s.ly = M.damp(s.ly, (s.y + .5) * s.h, 14, dt);
        L.firstChild.style.transform = 'translate3d(' + (s.lx - 210).toFixed(1) + 'px,' + (s.ly - 210).toFixed(1) + 'px,0)'; L.style.opacity = s.z.toFixed(2);
      }
    });
    return active.size > 0;
  }
  document.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') { M.mouse.x = e.clientX; M.mouse.y = e.clientY; } }, { passive: true });
  document.addEventListener('pointerover', function (e) {
    if (e.pointerType !== 'mouse' || M.derulare || !M.activ) return;
    M.mouse.x = e.clientX; M.mouse.y = e.clientY;
    var c = e.target.closest ? e.target.closest(CARDURI) : null;
    if (c && c.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) c = null;   // cât se scrie într-un card, el stă pe loc
    if (c === vrea) return; vrea = c; clearTimeout(tv);
    if (sus && sus !== c) { iese(sus); sus = null; }
    if (c && c !== sus) tv = setTimeout(function () { if (vrea === c && !M.derulare) { sus = c; intra(c); } }, 60);
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', function () { if (sus) iese(sus); sus = vrea = null; clearTimeout(tv); });
  document.addEventListener('focusin', function () { if (sus && sus.contains(document.activeElement)) { iese(sus); sus = vrea = null; } });
  var geam = document.createElement('div'), gx = null, gy = 0; geam.id = 'geam'; geam.hidden = true; geam.setAttribute('aria-hidden', 'true');
  geam.addEventListener('pointermove', function (e) {
    if (gx === null) { gx = e.clientX; gy = e.clientY; }
    if (Math.abs(e.clientX - gx) + Math.abs(e.clientY - gy) > 4) geam.hidden = true;
  }, { passive: true });
  geam.addEventListener('pointerdown', function () { geam.hidden = true; });
  window.addEventListener('scroll', function (e) {
    if (!M.derulare && e.target === document && fin.matches && document.body) { if (!geam.isConnected) document.body.appendChild(geam); gx = null; geam.hidden = false; }
    M.derulare = true; clearTimeout(derT); clearTimeout(tv); if (sus) iese(sus); sus = vrea = null;
    derT = setTimeout(function () { M.derulare = false; geam.hidden = true; }, 130);
  }, { passive: true, capture: true });
})();

/* scena.js — fundalul comun al ecranului de conectare și al contului: stadionul, lumina temei și vremea.
   La conectare rulează stadionul viu al primei pagini (public/assets/stadion.js); în cont rămâne o imagine deja estompată, fără cost la derulare.
   Vremea: o plăcuță desenată o singură dată pe strat, coborâtă de compozitorul browserului (transform), deci derularea nu o simte. */
(function () {
  'use strict';
  var H = document.documentElement, S = document.getElementById('scena'); if (!S) return;
  S.innerHTML = '<div class="sc-stadion"></div><div class="sc-viu hero" data-mouse="#auth-screen" data-minge=".655"><div class="copy"></div></div><div class="sc-umbra"></div><div class="sc-lumina"></div><div class="sc-raze"><i></i><i></i></div><div class="sc-vreme"></div>';
  var viuEl = S.querySelector('.sc-viu'), vreme = S.querySelector('.sc-vreme'), slab = navigator.deviceMemory && navigator.deviceMemory < 3;

  /* ── vremea ── */
  var FEL = {                                                                       // [mărimea plăcii, picături, secunde pe cădere, deplasare laterală, opacitate]
    zapada: [[420, 26, 11, 60, .8], [300, 30, 17, -36, .5], [210, 26, 26, 21, .35]],
    petale: [[460, 9, 13, 90, .8], [340, 9, 20, -70, .5]],
    ploaie: [[360, 34, .62, -40, .5], [300, 44, .95, -33, .3]]
  };
  function placa(fel, k, n, strat) {
    var c = document.createElement('canvas'), d = Math.min(1.5, devicePixelRatio || 1); c.width = c.height = Math.round(k * d); var g = c.getContext('2d'); g.scale(d, d);
    var s = 7 + strat * 13, r = function () { return (s = s * 16807 % 2147483647) / 2147483647; }; for (var q = 0; q < 5; q++) r();
    for (var i = 0; i < n; i++) {
      var x = r() * k, y = r() * k, m = r(), pune = function (f) { [-k, 0, k].forEach(function (a) { [-k, 0, k].forEach(function (b) { g.save(); g.translate(x + a, y + b); f(); g.restore(); }); }); };   // pe margini continuă în placa vecină
      if (fel === 'zapada') { var R = [2.6, 1.8, 1.2][strat] * (.6 + m * .8); pune(function () { var o = g.createRadialGradient(0, 0, 0, 0, 0, R * 1.7); o.addColorStop(0, 'rgba(255,255,255,.95)'); o.addColorStop(.45, 'rgba(238,246,255,.7)'); o.addColorStop(1, 'rgba(230,242,255,0)'); g.fillStyle = o; g.beginPath(); g.arc(0, 0, R * 1.7, 0, 6.3); g.fill(); }); }
      else if (fel === 'petale') { var a = r() * 6.3, z = (strat ? .7 : 1) * (.7 + m * .6); pune(function () { g.rotate(a); g.scale(z, z * (.5 + m * .5)); var o = g.createLinearGradient(-7, -7, 7, 7); o.addColorStop(0, '#ffe3f0'); o.addColorStop(1, '#ff9fc8'); g.fillStyle = o; g.beginPath(); g.moveTo(0, -9); g.bezierCurveTo(9, -6, 7, 6, 0, 9); g.bezierCurveTo(-7, 6, -9, -6, 0, -9); g.fill(); }); }
      else { var L = (strat ? 26 : 40) * (.7 + m * .6); pune(function () { var o = g.createLinearGradient(L * .11, -L, 0, 0); o.addColorStop(0, 'rgba(200,222,255,0)'); o.addColorStop(1, 'rgba(214,232,255,.75)'); g.strokeStyle = o; g.lineWidth = strat ? 1 : 1.3; g.beginPath(); g.moveTo(L * .11, -L); g.lineTo(0, 0); g.stroke(); }); }
    }
    return 'url(' + c.toDataURL('image/png') + ')';
  }
  var pus = '';
  function arata() {
    var v = H.dataset.vreme || 'senin', F = localStorage.getItem('rgb_fx_level') === 'off' || rgMotion.redus ? null : FEL[v];
    vreme.classList.toggle('pornit', !!F); if (!F || pus === v) return; pus = v;
    vreme.innerHTML = ''; F.slice(0, slab ? 1 : 9).forEach(function (f, i) {
      var e = document.createElement('i'); e.style.cssText = '--t:' + f[0] + ';--d:' + f[2] + 's;--dx:' + (v === 'ploaie' ? f[3] : 0) + ';--o:' + f[4] + ';--img:' + placa(v, f[0], f[1], i); vreme.appendChild(e);
    });
  }
  /* zăpada și petalele sunt aceleași cu tema de profil de pe telefon; ploaia și cerul senin există doar aici */
  function citeste() { var w = localStorage.getItem('rgb_weather'), p = localStorage.getItem('rgb_profile_theme'); H.dataset.vreme = w === 'ploaie' ? w : p === 'male' ? 'zapada' : p === 'female' ? 'petale' : 'senin'; arata(); window.dispatchEvent(new CustomEvent('rg-vreme', { detail: H.dataset.vreme })); }
  window.rgVreme = function (v) {
    var p = { zapada: 'male', petale: 'female' }[v] || 'none', acum = localStorage.getItem('rgb_profile_theme') || 'none';
    if (v === 'ploaie') localStorage.setItem('rgb_weather', v); else localStorage.removeItem('rgb_weather');
    if (p !== acum && window.setProfileTheme) setProfileTheme(p === 'none' ? acum : p);   // apăsarea opțiunii active o stinge
    citeste();
  };
  new MutationObserver(citeste).observe(document.body, { attributes: true, attributeFilter: ['data-pfs'] });
  document.addEventListener('visibilitychange', function () { if (document.hidden) H.dataset.ascuns = ''; else delete H.dataset.ascuns; });

  /* ── stadionul viu, doar cât ecranul de conectare e deschis ── */
  var api = null, pornit = false;
  function porneste() {
    if (pornit || rgMotion.redus || innerWidth < 1000 || slab || !window.WebGL2RenderingContext) return; pornit = true;
    var cv = document.createElement('canvas'); cv.id = 'teren'; viuEl.prepend(cv);
    window.__stadionGata = function (a) { api = a; if (H.dataset.stare !== 'login') return opreste(); viuEl.classList.add('gata'); };
    var s = document.createElement('script'); s.src = window.RG_STADION; s.onerror = function () { pornit = false; }; document.head.appendChild(s);
  }
  function opreste() { if (!pornit) return; pornit = false; if (api && api.destroy) api.destroy(); api = null; viuEl.classList.remove('gata', 'viu'); var c = document.getElementById('teren'); if (c) c.remove(); }
  window.addEventListener('rg-stare', function (e) { if (e.detail === 'login') setTimeout(porneste, 750); });
  window.addEventListener('rg-trecut', function (e) { if (e.detail !== 'login') opreste(); });
  window.addEventListener('rg-stare', function (e) { if (e.detail !== 'login' && !H.dataset.trece) opreste(); });

  /* ── temele sunt lumini: aceeași scenă, alt reflector ── */
  var aplica = window.applyThemeById;
  if (aplica) window.applyThemeById = function (id) { var r = aplica.apply(this, arguments); H.dataset.tema = localStorage.getItem('rgb_theme') || id || 'neon'; window.dispatchEvent(new CustomEvent('rg-tema')); return r; };

  window.rgScena = { vreme: citeste, minge: function () { if (api && api.kick) api.kick(Math.random() * 1.5 - .75, Math.random() * 1.4 - .7); } };
  citeste(); if (H.dataset.stare === 'login') window.addEventListener('load', function () { setTimeout(porneste, 60); });
})();

/* layout-shell.js — așază pagina: panoul jucătorului, ordinea primei pagini, meniul și pagina de bilete.
   Elementele aplicației se MUTĂ, nu se copiază: id-urile, funcțiile și explicațiile de pe carduri rămân legate de aceleași noduri. */
(function () {
  'use strict';
  var H = document.documentElement, $ = function (id) { return document.getElementById(id); };
  var q = function (s, c) { return (c || document).querySelector(s); };
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
  var F = window.rgF = function (s) { var a = [].slice.call(arguments, 1); return s.replace(/\{\}/g, function () { return a.shift(); }); };
  var loc = function () { try { return I18N.locale(); } catch (e) { return 'ro-RO'; } };
  /* cifrele se scriu ca în limba aleasă: 1.175, 34,5%, −65 */
  var N = window.rgN = function (v, z) { return (+v || 0).toLocaleString(loc(), { minimumFractionDigits: z || 0, maximumFractionDigits: z === undefined ? 2 : z }).replace(/^-/, '−'); };
  var user = function () { return typeof getCurrentUser === 'function' ? getCurrentUser() : null; };
  function dupa(nume, f) {                                                   // f rulează după funcția aplicației, cu aceleași argumente
    var o = window[nume]; if (typeof o !== 'function') return;
    window[nume] = function () { var r = o.apply(this, arguments); try { f.apply(this, arguments); } catch (e) { console.error('[asezare]', nume, e); } return r; };
  }

  /* ── panoul jucătorului ── */
  var L = el('aside', '', '<section id="cartela" aria-label="Nivelul meu"><div class="cartela-corp"></div><div class="stats-grid"></div></section>');
  L.id = 'lateral'; q('.app-wrapper').insertBefore(L, q('.spa-page'));
  var corp = q('.cartela-corp', L), forma = $('form-circles').closest('.stat-card'); q('.stats-grid', L).appendChild(forma);
  window.rgCartela = function () {
    var u = user(); L.classList.toggle('vizitator-lat', !u); forma.hidden = !getCurrentBets().some(function (b) { return b.status !== 'pending'; });
    if (!u) {
      corp.innerHTML = '<h2>Vizitator</h2><p class="vizitator">Biletele tale se salvează în contul tău și apar și pe telefon.</p><button type="button" class="main-btn">Intră în cont</button>';
      q('button', corp).onclick = function () { authShowScreen(); }; return;
    }
    var xp = parseInt(localStorage.getItem('rgb_xp')) || 0, l = getUserLevelData(xp);
    if (!q('#lat-nume', corp)) corp.innerHTML = '<div class="cartela-sus"><h2 id="lat-nume" data-text-liber></h2><span class="nivel" id="lat-nivel"></span></div><div class="bara"><i id="lat-xp"></i></div><div class="cartela-xp"><b id="lat-xp-acum" data-text-liber></b><span id="lat-xp-rest"></span></div>';
    $('lat-nume').textContent = $('lat-nume').title = u.username; $('lat-nivel').textContent = F('Nivel {}', l.level);
    $('lat-xp-acum').textContent = N(xp) + ' XP'; $('lat-xp-rest').textContent = l.isMax ? '' : F('încă {} până la {}', N(l.requiredXP - l.progressXP), l.level + 1);
    requestAnimationFrame(function () { $('lat-xp').style.setProperty('--p', (l.isMax ? 1 : l.requiredXP ? l.progressXP / l.requiredXP : 0).toFixed(3)); });
    window.dispatchEvent(new CustomEvent('rg-cartela', { detail: { nume: u.username, nivel: l.level } }));
  };

  /* ── prima pagină: profitul, cifrele, biletele care așteaptă, obiectivul și banca, calendarul, restul ── */
  var A = $('page-home');
  (function () {
    var pc = q('.pc-wrap', A), bh = q('.bankroll-health-card', A), grila = q('.bh-grid', bh);
    var linie = el('div', 'pc-linie bankroll-health-card'); linie.appendChild($('bh-roi').closest('.bh-cell')); linie.appendChild(el('span', 'pc-expl')); $('pc-value').after(linie);
    q('.pc-title', pc).innerHTML = '<b>Profit net</b><span id="pc-portofoliu" data-text-liber></span>';
    q('.pc-range [data-range=all]', pc).textContent = 'Toate';
    grila.classList.add('stats-grid'); grila.prepend($('total-wr').closest('.stat-card'));
    /* banca: portofoliul, suma de start și retragerea profitului, într-un singur loc */
    var b = el('section', 'form-card', '<div class="sec-title">Bancă</div><div class="doua"><div class="camp"><span>Portofoliu</span></div><div class="camp"><span>Banca de start</span></div></div>'); b.id = 'banca'; A.appendChild(b);
    var c = b.querySelectorAll('.camp'), vechi = $('budget-input').closest('.stat-card'); c[0].appendChild($('portfolioSelect')); c[1].appendChild($('budget-input')); vechi.remove();
    $('portfolioSelect').setAttribute('aria-label', 'Portofoliu'); $('budget-input').setAttribute('aria-label', 'Banca de start');
    var co = q('.btn-cashout-glitch', A), ambalaj = co.parentNode; co.innerHTML = '<i class="fa-solid fa-hand-holding-dollar" aria-hidden="true"></i><span data-i18n="cashout_reset">Retrage profitul</span>'; b.appendChild(co); ambalaj.remove();
    var P = el('section', 'form-card', '<div class="cap"><span>Bilete în așteptare</span><button type="button" id="toate-biletele">Toate biletele</button></div><div id="lista-asteptare"></div>'); P.id = 'in-asteptare';
    q('#toate-biletele', P).onclick = function () { navigateTo('addbet', null); };
    A.appendChild(P);
    A.querySelectorAll('.sec-title').forEach(function (t) { t.childNodes.forEach(function (n) { if (n.nodeType === 3 && !/\p{L}/u.test(n.nodeValue)) n.nodeValue = ''; }); });      // semnele din fața titlurilor
    q('.btn-plasma-blast', A).firstChild.nodeValue = '';
    var cr = [].find.call(A.children, function (x) { return /©|Copyright/i.test(x.textContent) && !x.className; }); if (cr) cr.className = 'drepturi';
  })();

  /* cifrele de pe prima pagină, după fiecare calcul al aplicației */
  function cifre() {
    var r = parseFloat($('bh-roi').textContent) || 0, p = portfolios.find(function (x) { return x.id === currentPortfolioId; }), cur = getCurrency();
    $('bh-roi').textContent = N(r, 1) + '%'; $('bh-yield').textContent = N(parseFloat($('bh-yield').textContent) || 0, 1) + '%';
    ['bh-staked', 'bh-drawdown'].forEach(function (id) { var e = $(id); e.innerHTML = N(parseFloat(e.textContent), 0) + ' <span class="bh-unit">' + cur + '</span>'; });
    $('bh-drawdown').classList.toggle('pos', false);
    tinta();
    var nume = $('pc-portofoliu'); nume.textContent = p && portfolios.length > 1 ? p.name : '';
  }
  /* sub inel: cât profit s-a strâns din obiectiv, în bani; procentul e deja în inel */
  function tinta() { var o = parseFloat($('target-input').value) || 0, p = parseFloat($('total-p').textContent.replace('−', '-')) || 0; $('targetText').textContent = o > 0 ? F('Profit {} din {}', N(p, 0), N(o, 0) + ' ' + getCurrency()) : ''; }
  /* zilele săptămânii se scriu din calendarul browserului: „Sa” înseamnă sâmbătă în engleză și marți în turcă */
  function zile() {
    var w = q('.cal-weekdays', A), l = loc(), k = /^(pt|tr)/.test(l) ? 3 : 2; w.setAttribute('data-no-i18n', '');
    [].forEach.call(w.children, function (d, i) { var z = new Date(2026, 0, 5 + i).toLocaleDateString(l, { weekday: /^zh/.test(l) ? 'narrow' : 'short' }).replace('.', '').slice(0, k); d.textContent = z.charAt(0).toLocaleUpperCase(l) + z.slice(1); });
  }
  zile(); $('langSelect').addEventListener('change', function () { setTimeout(zile, 0); }); window.addEventListener('load', zile);
  function linia() {
    var v = $('pc-value'), cur = getCurrency(), t = v.textContent.replace(cur, '').trim(), retrase = rgRetragere(portfolios.find(function (x) { return x.id === currentPortfolioId; }), getCurrentBets()).scoase, dec = getCurrentBets().filter(function (b) { return b.status !== 'pending' && !retrase.has(b.id); }).length;
    v.innerHTML = '<span></span><small></small>'; v.firstChild.textContent = t; v.lastChild.textContent = cur;
    var p = portfolios.find(function (x) { return x.id === currentPortfolioId; }), tot = chartRange === 'all' || !dec, e = q('.pc-expl', A);
    var banca = p ? +p.budget || 0 : 1000;                                     // fără bancă de start nu există randament
    $('bh-roi').closest('.bh-cell').hidden = !tot || !(banca > 0);
    e.textContent = tot ? (banca > 0 ? F('randament, din {} la început', N(banca) + ' ' + cur) : F('Scrie banca de start ca să vezi randamentul.')) : F('în ultimele {} bilete decise, din {}', Math.min(dec, +chartRange), dec);
  }
  dupa('renderStatsOnly', cifre); dupa('updateTargetMeter', tinta);
  dupa('updateChart', linia);
  dupa('render', function () { var ob = $('rg-ob'); if (ob && bets.length) ob.remove(); rgCartela(); if (window.rgAsteptare) rgAsteptare(); }); dupa('updateXPUI', function () { rgCartela(); });

  /* ── biletele: formularul stă lângă listă, filtrele pe un rând, cu nume în loc de semne ── */
  (function () {
    var B = $('page-addbet'), bare = B.querySelectorAll('.filter-bar'), sp = { all: 'Toate sporturile', football: 'Fotbal', tennis: 'Tenis', basketball: 'Baschet', other: 'Altele' };
    var f = el('div', 'filtre'); bare[0].before(f); f.append(bare[0], bare[1]);
    bare[1].querySelectorAll('button').forEach(function (b) { b.textContent = sp[b.dataset.sport]; });
    bare[0].querySelector('[data-filter=win]').textContent = 'Câștigate'; bare[0].querySelector('[data-filter=loss]').textContent = 'Pierdute';
    B.querySelectorAll('.sport-pill').forEach(function (p) { p.textContent = sp[p.dataset.sportPill]; p.tabIndex = 0; p.setAttribute('role', 'button'); p.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); p.click(); } }); });
    B.querySelectorAll('.star-btn').forEach(function (s, i) { s.innerHTML = '<i class="fa-solid fa-star" aria-hidden="true"></i>'; s.setAttribute('aria-label', F('Încredere: {} din 5', i + 1)); });
    q('.sec-title[data-i18n=active_hist]', B).remove(); q('.page-top-title .icon-btn', B).setAttribute('aria-label', 'Reîmprospătează');
    var card = $('add-ticket-card'), r = card.querySelectorAll(':scope > .row'); r[3].classList.add('rand-ora'); q('.sec-title:not(:first-child)', card).classList.add('et-incredere');
    [['event-league', 'Liga'], ['event-name', 'Meciul'], ['event-market', 'Pronosticul'], ['event-odds', 'Cota'], ['ticket-date', 'Data biletului'], ['stake', 'Miză']].forEach(function (x) { $(x[0]).setAttribute('aria-label', x[1]); });
    var trimite = card.querySelector('.main-btn:not(#add-match-btn)'); trimite.id = 'pune-bilet';
    q('#totalOddsBar span', card).textContent = 'Cota totală'; $('event-time').setAttribute('aria-label', 'Ora începerii');
    q('.streak-bar', B).before(f);
  })();

  /* ── titluri de pagină și cursoare cu umplere ── */
  function titlu(p, t) { var x = el('div', 'page-top-title', '<h1></h1>'); x.firstChild.textContent = t; p.prepend(x); }
  function cursoare(r) { (r || document).querySelectorAll('input[type=range]').forEach(function (i) { i.style.setProperty('--v', ((i.value - i.min) / (i.max - i.min) * 100).toFixed(1) + '%'); }); }
  document.addEventListener('input', function (e) { if (e.target.type === 'range') setTimeout(function () { cursoare(e.target.closest('.lab-card,.form-card') || document); }, 0); });
  /* în română, forma unei echipe se scrie cu V, E, Î (victorie, egal, înfrângere) */
  function pastile() { var L = { ro: 'VEÎ', en: 'WDL', it: 'VNS', es: 'GEP', de: 'SUN', pt: 'VED', ru: 'ВНП', zh: '胜平负', fr: 'VND', tr: 'GBM', bg: 'ПРЗ', cs: 'VRP' }[currentLang] || 'WDL'; ['w', 'd', 'l'].forEach(function (k, i) { document.querySelectorAll('.form-pill.fp-' + k + ',.form-badge.fb-' + k).forEach(function (b) { if (b.textContent.trim() !== L[i]) b.textContent = L[i]; }); }); }
  dupa('buildLabUI', function () { var p = $('page-lab'); if (!q('.page-top-title', p)) titlu(p, 'Laborator'); pastile(); }); dupa('renderResults', pastile); window.addEventListener('load', pastile); $('langSelect').addEventListener('change', function () { setTimeout(pastile, 0); }); pastile();
  dupa('buildMatchUI', function () { var p = $('page-match'); if (!q('.page-top-title', p)) titlu(p, 'Simulator'); cursoare(p); });
  dupa('dssReset', function () { cursoare($('page-match')); });
  [['page-lab', 'Laborator'], ['page-match', 'Simulator']].forEach(function (x) { var p = $(x[0]); if (p.children.length && !q('.page-top-title', p)) titlu(q('.lab-card', p) ? q('.lab-card', p).parentNode : p, x[1]); }); cursoare();
  function barS() { var b = q('#page-social .soc-action-bar'); if (b && !q('.titlu', b)) b.prepend(el('h1', 'titlu', 'Social')); }
  dupa('buildSocialPage', barS); barS();

  /* ── pagina blocată: spune ce calculează și cât costă, cu pagina adevărată în spate ── */
  var LACAT = {
    'page-lab': ['Laboratorul de meciuri', 'Calculează șansele unui meci din goluri și formă, apoi le compară cu cotele tale.', ['Șanse pentru 1X2, goluri și ambele marchează', 'Zece mii de simulări pentru fiecare meci', 'Cotele care plătesc mai mult decât riscul']],
    'page-match': ['Simulatorul de meci', 'Joacă meciul minut cu minut, din puterea celor două echipe.', ['Atacul, apărarea și disciplina fiecărei echipe', 'Reprize, goluri, cornere și cartonașe', 'Raport cu șanse și cote la final']]
  };
  function lacat(p) {
    var o = q('#' + p + ' .premium-lock-overlay'), d = LACAT[p]; if (!o || !d || q('h2', o)) return;
    var pret = (/\d[\d.,]*\s*€/.exec(o.textContent) || [''])[0];
    o.innerHTML = '<h2></h2><p></p><ul></ul><button type="button" class="main-btn"><i class="fa-solid fa-crown" aria-hidden="true"></i><span>Activează Premium</span></button><p class="pret"></p>';
    q('h2', o).textContent = d[0]; q('p', o).textContent = d[1]; d[2].forEach(function (t) { var li = el('li', '', '<i class="fa-solid fa-check" aria-hidden="true"></i><span></span>'); li.lastChild.textContent = t; q('ul', o).appendChild(li); });
    q('.pret', o).textContent = pret ? F('{} pe lună, îl oprești oricând din Google Play.', pret) : ''; q('button', o).onclick = function () { openUpgradeAction(p === 'page-match' ? 'sim' : 'lab'); };
  }
  dupa('premiumInjectLock', function (p) { lacat(p); }); lacat('page-lab'); lacat('page-match');

  /* ── profilul: numele lângă poză, descrierea în dreapta, apoi „Stadionul tău”: lumina și vremea ── */
  var LUMINI = [['neon', 'Nocturnă', '#26d0ff'], ['obsidian', 'Aurie', '#ffcc00'], ['emerald', 'Smarald', '#2fd58a'], ['inferno', 'Apus', '#ff7a45'], ['vortex', 'Violet', '#a58bff']];
  var VREME = [['senin', 'Senin', 'fa-moon'], ['zapada', 'Zăpadă', 'fa-snowflake'], ['petale', 'Petale', 'fa-spa'], ['ploaie', 'Ploaie', 'fa-cloud-rain']];
  function optiune(cls, html, nume, activ, f) { var b = el('button', 'opt' + (cls ? ' ' + cls : ''), html); b.type = 'button'; if (cls === 'doar') { b.title = nume; b.setAttribute('aria-label', nume); } else b.appendChild(el('span')).textContent = nume; b.setAttribute('aria-pressed', activ); b.onclick = f; return b; }
  function grup(t, op) { var f = el('fieldset', '', '<legend></legend><div class="optiuni"></div>'); f.firstChild.textContent = t; op.forEach(function (o) { f.lastChild.appendChild(o); }); return f; }
  function stadion() {
    var c = $('stadionul-tau'); if (!c) return; c.innerHTML = '<div class="sec-title">Stadionul tău</div>';
    c.appendChild(grup('Lumina', LUMINI.map(function (l) { return optiune('', '<i class="culoare" style="--c:' + l[2] + '"></i>', l[1], (localStorage.getItem('rgb_theme') || 'neon') === l[0], function () { setTheme(l[0]); stadion(); }); })));
    c.appendChild(grup('Vremea pe stadion', VREME.map(function (v) { return optiune('', '<i class="fa-solid ' + v[2] + '" aria-hidden="true"></i>', v[1], H.dataset.vreme === v[0], function () { rgVreme(v[0]); stadion(); }); })));
  }
  /* pe telefon cartela cu nivelul nu mai apare pe Profil: nivelul stă sub nume */
  function nivelProfil() {
    var c = q('#page-profile .prof-nivel'); if (!c) return; c.hidden = !user() || !$('lat-nivel'); if (c.hidden) return;
    c.firstChild.textContent = $('lat-nivel').textContent; c.lastChild.textContent = [$('lat-xp-acum').textContent, $('lat-xp-rest').textContent].filter(Boolean).join(', ');
  }
  window.addEventListener('rg-cartela', nivelProfil);
  function profil() {
    var P = $('page-profile'), h = q('.prof-hero-modern', P); if (!h || $('stadionul-tau')) return;
    var n = q('.prof-name-container', h), b = q('.prof-nume', n) || el('div', 'prof-nume'); if (!b.parentNode) { [].slice.call(n.children).forEach(function (x) { if (x.id !== 'rgb-bio') b.appendChild(x); }); n.prepend(b); }
    if (!q('.prof-nivel', b)) b.appendChild(el('span', 'prof-nivel', '<span class="nivel"></span><span class="pn-xp"></span>')); nivelProfil();
    randEfecte();
    var s = el('section', 'form-card'); s.id = 'stadionul-tau'; P.appendChild(s); stadion();
  }
  /* „Efecte” stă la preferințe, după sunete și vibrații */
  function randEfecte() {
    var P = $('page-profile'), ef = [].find.call(P.querySelectorAll('.pf2-set>.prof-row'), function (x) { return /cycleLevel/.test(x.getAttribute('onclick')); }), vb = [].find.call(P.querySelectorAll('.pf2-srow'), function (x) { return /haptic/.test(x.getAttribute('onclick')); }); if (ef && vb && vb.nextSibling !== ef) vb.after(ef);
  }
  dupa('buildProfilePage', function () { profil(); randEfecte(); setTimeout(randEfecte, 60); });
  var pas = setInterval(function () { if (window.buildProfilePage && buildProfilePage._pf2) { clearInterval(pas); dupa('buildProfilePage', function () { profil(); randEfecte(); }); buildProfilePage._pf2 = true; } }, 250); setTimeout(function () { clearInterval(pas); }, 20000);   // profile-futuro.js se leagă mai târziu
  window.addEventListener('rg-vreme', function () { if (document.body.getAttribute('data-page') === 'profile') stadion(); });

  /* ── pagina Premium: pe calculator butonul și garanțiile stau în cardul ofertei ── */
  dupa('openUpgradeModal', function () {
    var U = $('rg-up'), l = U && q('.rg-offer .rg-legal', U); if (!l || !matchMedia('(min-width:1000px)').matches) return;
    l.before($('rg-buy'), q('.rg-trust', U));
  });

  /* ── meniul ── */
  var nav = $('bottomNav'), pr = el('button', 'web-only', '<span><i class="fa-solid fa-crown" aria-hidden="true"></i> Premium</span><i class="fa-solid fa-chevron-right" aria-hidden="true"></i>'); pr.id = 'sina-premium'; pr.type = 'button';
  pr.onclick = function () { openUpgradeAction(); }; nav.appendChild(pr); nav.setAttribute('aria-label', 'Meniul principal');
  [['home', 'Acasă'], ['lab', 'Laborator'], ['match', 'Simulator'], ['social', 'Social']].forEach(function (x) { var t = q('.nav-btn[data-page=' + x[0] + '] .nav-label-text', nav); t.removeAttribute('data-no-i18n'); t.textContent = x[1]; });
  q('.nav-center-lbl', nav).textContent = 'Bilete';
  /* pe telefon, abonamentul se deschide din bara de sus */
  (function () { var b = el('button', 'top-premium', '<i class="fa-solid fa-crown" aria-hidden="true"></i>'); b.type = 'button'; b.title = 'Premium'; b.setAttribute('aria-label', 'Premium'); b.onclick = function () { openUpgradeAction(); }; q('.top-bar-right').prepend(b); })();
  /* pe calculator „Mesaje” e în meniu, deci semnul cu necitite se mută acolo; jos rămân insignele și limba, cu numele lor */
  (function () {
    var ins = q('.top-badges-btn'), lim = q('.lang-selector'), cod = el('span', 'eti', ''), nb = $('notifBadge'), sel = $('langSelect'); ins.appendChild(el('span', 'eti', 'Insigne')); lim.insertBefore(cod, sel); cod.dataset.textLiber = '';
    ins.setAttribute('aria-label', 'Insigne'); sel.setAttribute('aria-label', 'Limba');
    var arata = function () {
      cod.textContent = String(sel.value || 'ro').toUpperCase();
      var m = q('.nav-btn[data-page=messages]', nav); if (!m) return; var s = q('.notif-badge', m) || m.appendChild(el('span', 'notif-badge')); s.textContent = nb.textContent; s.hidden = nb.style.display === 'none';
    };
    new MutationObserver(arata).observe(nb, { childList: true, attributes: true, characterData: true, subtree: true }); sel.addEventListener('change', arata); window.addEventListener('load', function () { setTimeout(arata, 100); setTimeout(arata, 1900); }); arata();
  })();
  function activ(p) {
    nav.querySelectorAll('.nav-btn,.nav-btn-center').forEach(function (b) { var on = (b.dataset.page || 'addbet') === p; b.classList.toggle('activ', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  }
  window.rgPage = function (p) { activ(p); window.dispatchEvent(new CustomEvent('rg-pagina', { detail: p })); };
  window.rgActiv = function () { activ(document.body.getAttribute('data-page') || 'home'); };
  rgActiv(); rgCartela();
  H.dataset.asezat = '';
})();

/* lumini.js — luminile alb-albastre ale containerelor din cont. Dă fiecărui container clasa „lum” (muchia luminată, lumini.css) și pornește mișcarea:
   • la prima apariție pe ecran containerul urcă și i se aprinde lumina, pe rând
   • din când în când, și la trecerea mouse-ului, o lumină aleargă pe muchia unui singur container
   Misiunile și „Pariază responsabil” au sticla și muchia, fără mișcare. „Reduce motion” și efectele oprite din Profil opresc animațiile. */
(function () {
  'use strict';
  var W = document.querySelector('.app-wrapper') || document.body, H = document.documentElement, body = document.body, M = window.rgMotion;
  var CONT = '.stat-card,.form-card,.bankroll-health-card,.target-card,.chart-wrap,.bet-item,.soc-post-card,.lab-card,.card,#cartela,.rg-bilet,.msg-section,.prof-hero-modern,.prof-stats-grid,.pf2-card,.pf2-set,.prof-section-card,.sf-state,.rg-banner,#rg-ob';
  var CALM = '#daily-quests-container,.rg-banner';
  /* podeaua se redesenează în culoarea temei alese */
  function podea(a, b) {
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 130" preserveAspectRatio="none">', i, x, h, y;
    function g(id, c, o1, o2, x2, y2) { return '<linearGradient id="' + id + '" x1="0" y1="0" x2="' + x2 + '" y2="' + y2 + '"><stop offset="0" stop-color="' + c + '" stop-opacity="' + o1 + '"/><stop offset="1" stop-color="' + c + '" stop-opacity="' + o2 + '"/></linearGradient>'; }
    function l(x1, y1, x2, y2, c, o, w) { return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + c + '" stroke-opacity="' + o + '" stroke-width="' + w + '" vector-effect="non-scaling-stroke"/>'; }
    s += '<defs>' + g('f', a, 0, .2, 0, 1) + g('r', a, 0, .34, 0, 1) + '<linearGradient id="o" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="400" y2="0"><stop offset="0" stop-color="' + a + '" stop-opacity="0"/><stop offset=".5" stop-color="' + b + '" stop-opacity=".9"/><stop offset="1" stop-color="' + a + '" stop-opacity="0"/></linearGradient></defs>';
    s += '<rect y="54" width="400" height="76" fill="url(#f)"/>';
    for (i = 0; i < 34; i++) { x = 14 + i * 11.3; h = 10 + Math.abs(Math.sin(i * 1.7)) * 34 * Math.sin((i + 1) / 35 * Math.PI) + 6; s += '<rect x="' + x.toFixed(1) + '" y="' + (54 - h).toFixed(1) + '" width="' + (i % 3 ? 2 : 3.4) + '" height="' + h.toFixed(1) + '" fill="url(#r)"/>'; }
    for (i = -12; i <= 12; i++) s += l(200 + i * 17, 54, 200 + i * 52, 130, a, .34, 1);
    [57, 62, 69, 79, 93, 112].forEach(function (v, k) { s += l(0, v, 400, v, a, .14 + k * .045, 1); });
    s += l(0, 54, 400, 54, 'url(#o)', .3, 5) + l(0, 54, 400, 54, 'url(#o)', 1, 1.3);
    for (i = -6; i <= 6; i += 2) [[62, .7], [79, .55], [112, .4]].forEach(function (p) { y = p[0]; x = 200 + i * (17 + (y - 54) / 76 * 35); s += '<rect x="' + (x - 1) + '" y="' + (y - 1) + '" width="2" height="2" fill="' + b + '" fill-opacity="' + p[1] + '"/>'; });
    return 'url("data:image/svg+xml,' + encodeURIComponent(s + '</svg>') + '")';
  }
  window.rgPodea = podea;   // holo.js desenează cu ea podeaua în culoarea fiecărui container
  function culoare(n, d) { var x = getComputedStyle(H).getPropertyValue(n).trim().split(/[\s,]+/); return 'rgb(' + (x.length === 3 ? x.join(',') : d) + ')'; }
  function pardoseala() { H.style.setProperty('--podea', podea(culoare('--alba', '78,164,255'), culoare('--alb', '236,246,255'))); }
  /* farul, unda, fasciculul și praful: numai pe câteva containere care se văd, ca derularea să rămână ușoară */
  function viu(c) {
    var s = document.createElement('span'); s.className = 'lum-viu'; s.setAttribute('aria-hidden', 'true'); s.innerHTML = '<i class="scan"></i><i class="far"></i><i class="unda"></i><i class="fir f1"></i><i class="fir f2"></i><i class="fir f3"></i>';
    s.style.setProperty('--d', (-Math.random() * 6).toFixed(2) + 's'); c.appendChild(s);
  }
  function stinge(c) { var s = c.querySelector(':scope>.lum-viu'); if (s) s.remove(); }
  function invie() {
    if (!merge() || M.incet) { W.querySelectorAll('.lum-viu').forEach(function (s) { s.remove(); }); return; }
    var max = innerWidth < 1000 ? 3 : 6, n = W.querySelectorAll('.lum-viu').length;
    vazute.forEach(function (c) {
      if (n >= max || !c.isConnected || c.classList.contains('lum-calm') || c.classList.contains('pc-wrap') || c.offsetHeight < 90 || c.querySelector(':scope>.lum-viu')) return;
      viu(c); n++;
    });
  }
  var vazute = new Set(), venite = new WeakSet(), rand = 0, randT = 0, ultim = null, cer = 0;
  function merge() { return H.dataset.stare === 'cont' && !M.redus && localStorage.getItem('rgb_fx_level') !== 'off'; }
  function gata(c, k) { c.classList.remove(k); if (k === 'lum-vine') c.style.removeProperty('--rand'); }
  function fuge(c) { if (!c || c.classList.contains('lum-calm') || c.classList.contains('lum-fuge') || c.classList.contains('lum-vine')) return; if (W.querySelector('.lum-fuge')) return; c.classList.add('lum-fuge'); setTimeout(gata, 2250, c, 'lum-fuge'); }
  var io = new IntersectionObserver(function (L) {
    L.forEach(function (e) {
      var c = e.target; if (!e.isIntersecting) { vazute.delete(c); stinge(c); return; } vazute.add(c);
      if (venite.has(c)) return; venite.add(c); if (!merge() || c.classList.contains('lum-calm')) return;
      var t = performance.now(); if (t - randT > 200) rand = 0; randT = t;
      var d = Math.min(rand++, 8) * 55; c.style.setProperty('--rand', d + 'ms'); c.classList.add('lum-vine'); setTimeout(gata, d + 850, c, 'lum-vine'); setTimeout(fuge, d + 900, c);
    });
    curand();
  });
  function cauta() {
    cer = 0; H.toggleAttribute('data-fara-efecte', localStorage.getItem('rgb_fx_level') === 'off');
    W.querySelectorAll(CONT).forEach(function (c) {
      if (c.classList.contains('lum')) return;
      var s = getComputedStyle(c); if (s.display === 'none' || s.display === 'contents' || s.borderTopWidth === '0px' || s.backgroundImage === 'none') return;   // cele fără ramă proprie sunt doar grupări în alt container
      if (c.id === 'add-ticket-card' && s.position === 'fixed') return;
      c.classList.add('lum'); if (c.matches(CALM) || c.closest(CALM)) c.classList.add('lum-calm'); io.observe(c);
    });
    invie();
  }
  function curand() { if (!cer) cer = setTimeout(cauta, 40); }
  new MutationObserver(curand).observe(W, { childList: true, subtree: true });
  new MutationObserver(function () { venite = new WeakSet(); curand(); }).observe(body, { attributes: true, attributeFilter: ['data-page'] });
  new MutationObserver(curand).observe(H, { attributes: true, attributeFilter: ['data-stare', 'data-schelet'] });
  new MutationObserver(function () { pardoseala(); curand(); }).observe(H, { attributes: true, attributeFilter: ['data-tema'] });
  document.addEventListener('pointerover', function (e) {
    if (e.pointerType !== 'mouse' || M.derulare || !merge()) return;
    var c = e.target.closest ? e.target.closest('.lum') : null; if (c === ultim) return; ultim = c; if (c) fuge(c);
  }, { passive: true });
  setInterval(function () {
    if (document.hidden || M.derulare || !merge() || W.querySelector('.lum-fuge')) return;
    vazute.forEach(function (c) { if (!c.isConnected) { vazute.delete(c); io.unobserve(c); } });
    var L = Array.from(vazute).filter(function (c) { return !c.classList.contains('lum-calm'); }); if (L.length) fuge(L[Math.floor(Math.random() * L.length)]);
  }, 3400);
  pardoseala(); cauta();
})();

/* holo.js — fiecare container primește un rol după ce arată (data-holo): de aici își ia culoarea, desenul din colț și podeaua (aspectul e în holo.css).
   La atingere (deget sau mouse) containerul se apleacă spre punctul atins, iar de acolo pornește un val de lumină.
   Calendarul nu are rol: își păstrează aspectul lui. */
(function () {
  'use strict';
  var M = window.rgMotion, D = document;
  /* rol · ce containere · culoarea („” = a temei) · desenul din colț (pe 100×100) · 1 = podea cu grilă în culoarea lui. Primul rol care se potrivește câștigă. */
  var R = [
    ['profit', '.chart-wrap.pc-wrap', '', ''],

    /* prima pagină */
    ['tabela', '#page-home>.bankroll-health-card', '78 164 255', ''],
    ['victorii', '.bh-grid>.stat-card', '57 217 138', '<circle cx="50" cy="50" r="34"/><circle cx="50" cy="50" r="25" stroke-dasharray="4 6"/><path d="M36 50l10 10 19-21" stroke-width="5"/>'],
    ['randament', '.bh-cell:has(#bh-yield)', '78 164 255', '<path d="M22 86V68M40 86V60M58 86V66M76 86V46" stroke-width="8"/><path d="M14 52l22-18 16 9 30-27M68 14h16v16"/>'],
    ['miza', '.bh-cell:has(#bh-staked)', '255 196 44', '<ellipse cx="58" cy="30" rx="28" ry="10"/><path d="M30 30v16c0 6 13 10 28 10s28-4 28-10V30M30 46v16c0 6 13 10 28 10s28-4 28-10V46M30 62v14c0 6 13 10 28 10s28-4 28-10V62"/>'],
    ['cadere', '.bh-cell:has(#bh-drawdown)', '255 107 127', '<path d="M10 24l22 20 14-10 20 34 22 12M72 80h18V62"/><path d="M10 90h80" stroke-dasharray="4 7"/>'],
    ['asteptare', '#in-asteptare', '255 170 60', '<circle cx="54" cy="46" r="36"/><circle cx="54" cy="46" r="29" stroke-dasharray="1 8" stroke-width="4"/><path d="M54 24v22l16 11" stroke-width="3"/>', 1],
    ['rand', '.rg-rand', '255 184 77', ''],
    ['obiectiv', '#goal3d', '255 204 40', '<path d="M8 16h84v58M8 16v58M8 30h84M8 44h84M8 58h84M22 16v58M36 16v58M50 16v58M64 16v58M78 16v58" stroke-width="1"/><circle cx="62" cy="62" r="15" stroke-width="3"/><path d="M62 53l8 6-3 10H57l-3-10z"/>', 1],
    ['banca', '#banca', '40 214 190', '<circle cx="54" cy="46" r="38"/><circle cx="54" cy="46" r="30" stroke-dasharray="3 6"/><circle cx="54" cy="46" r="9"/><path d="M54 16v21M54 55v21M24 46h21M63 46h21" stroke-width="4"/>', 1],
    ['sport', '#sport-distribution-section', '88 220 110', '<path d="M6 12h88v68H6zM50 12v68M6 30h16v32H6M94 30H78v32h16"/><circle cx="50" cy="46" r="14"/>', 1],
    ['misiuni', '#daily-quests-container', '168 135 255', '<path d="M56 6l30 17v34L56 74 26 57V23z"/><path d="M56 22l5 12 13 1-10 9 3 13-11-7-11 7 3-13-10-9 13-1z"/>', 1],
    ['misiune', '.quest-card', '168 135 255', ''],
    ['calculator', '#income-calculator', '34 211 238', '<path d="M22 8h60v84H22zM30 18h44v18H30z"/><path d="M32 48h8M48 48h8M64 48h8M32 62h8M48 62h8M64 62h8M32 76h8M48 76h8M64 76h8" stroke-width="7"/>', 1],
    ['responsabil', '.rg-banner', '255 148 92', '<path d="M56 8l32 12v24c0 22-14 36-32 44-18-8-32-22-32-44V20z"/><path d="M42 46l11 11 19-22" stroke-width="4"/>', 1],

    /* coloana jucătorului și biletele */
    ['jucator', '#cartela', '110 190 255', '<path d="M56 6l8 17 19 2-14 13 4 19-17-10-17 10 4-19-14-13 19-2z"/><path d="M30 66l26 12 26-12M30 78l26 12 26-12" stroke-width="3"/>', 1],
    ['forma', '#lateral .stats-grid>.stat-card', '110 230 170', '<path d="M4 52h20l9-28 15 52 11-36 9 18 6-6h22" stroke-width="3"/>', 1],
    ['serie', '.streak-bar', '255 122 50', '<path d="M56 6c5 20 26 26 26 50a26 26 0 0 1-52 0c0-12 7-19 11-24 1 10 6 13 9 14-5-17-1-30 6-40z"/>'],
    ['formular', '#add-ticket-card', '34 211 255', '<path d="M18 22h64v18a10 10 0 0 0 0 20v18H18V60a10 10 0 0 0 0-20z"/><path d="M50 38v24M38 50h24" stroke-width="4"/>', 1],
    ['bilet', '.rg-bilet', 'var(--c)', ''],

    /* laborator și simulator */
    ['tabela-meci', '.lab-matchup-card:has(.dss-sb-wrap)', '120 190 255', '', 1],
    ['duel', '.lab-matchup-card', '190 140 255', '<path d="M14 18l30 40M44 18L14 58M58 42l14 40 14-40" stroke-width="3"/>', 1],
    ['setari-meci', '.lab-card:has(.dss-global)', '130 170 255', '<path d="M12 26h76M12 50h76M12 74h76"/><circle cx="34" cy="26" r="8"/><circle cx="66" cy="50" r="8"/><circle cx="42" cy="74" r="8"/>', 1],
    ['echipa-a', '.lab-card:has(#lab-body-dssTeamA)', '70 150 255', '<path d="M12 48L52 14l40 34M22 42v44h60V42M42 86V62h20v24"/>', 1],
    ['echipa-b', '.lab-card:has(#lab-body-dssTeamB)', '255 95 115', '<path d="M54 8c5 0 7 6 7 12v17l31 19v10L61 56v20l10 8v8l-17-5-17 5v-8l10-8V56L16 66V56l31-19V20c0-6 2-12 7-12z"/>', 1],
    ['xg', '.lab-card:has(#lab-body-xg)', '255 204 40', '<circle cx="54" cy="46" r="34"/><circle cx="54" cy="46" r="18"/><circle cx="54" cy="46" r="4"/><path d="M54 4v18M54 70v18M12 46h18M78 46h18"/>', 1],
    ['goluri', '.lab-card:has(#lab-body-goals)', '78 164 255', '<circle cx="54" cy="46" r="38"/><path d="M54 30l16 12-6 19H44l-6-19zM54 30V8M70 42l20-7M64 61l13 18M44 61L31 79M38 42l-20-7"/>', 1],
    ['formaechipe', '.lab-card:has(#lab-body-form)', '57 217 138', '<path d="M14 84V56M32 84V34M50 84V48M68 84V20M86 84V40" stroke-width="9"/><path d="M6 90h88"/>', 1],
    ['model', '.lab-card:has(#lab-body-model)', '168 135 255', '<circle cx="22" cy="30" r="9"/><circle cx="22" cy="72" r="9"/><circle cx="56" cy="50" r="11"/><circle cx="86" cy="24" r="8"/><circle cx="86" cy="76" r="8"/><path d="M30 34l17 11M30 68l17-13M65 44l15-15M65 57l15 14"/>', 1],
    ['cote', '.lab-card:has(#lab-body-odds)', '255 170 60', '<circle cx="54" cy="46" r="36"/><path d="M42 58l26-26" stroke-width="4"/><circle cx="43" cy="34" r="6"/><circle cx="67" cy="57" r="6"/>', 1],
    ['rezultate', '.lab-results-card', '60 230 190', '<circle cx="54" cy="48" r="38"/><circle cx="54" cy="48" r="24"/><circle cx="54" cy="48" r="10"/><path d="M54 48l27-27" stroke-width="3"/>', 1],
    ['laborator', '.lab-card', '150 140 255', '<path d="M40 10h28M45 10v28L22 80c-3 6 0 10 6 10h52c6 0 9-4 6-10L63 38V10M32 64h44"/>', 1],
    ['celula', '.lab-stat-cell', '150 140 255', ''],

    /* comunitate și profil */
    ['postare', '.soc-post-card', '236 110 210', '<circle cx="26" cy="28" r="9"/><circle cx="76" cy="20" r="7"/><circle cx="56" cy="56" r="12"/><circle cx="22" cy="78" r="7"/><circle cx="84" cy="72" r="9"/><path d="M33 34l14 14M63 46l9-20M46 62L28 74M68 60l9 7"/>', 1],
    ['mesaje', '.msg-section', '45 212 220', '<path d="M14 30h62v46H14zM14 30l31 25 31-25"/><path d="M70 12a22 22 0 0 1 22 22M72 22a12 12 0 0 1 10 10"/>', 1],
    ['identitate', '.prof-hero-modern', '', '<path d="M30 78c-8-14-10-40 6-52 14-11 38-6 42 14M40 84c-7-14-8-34 0-42 9-9 24-4 24 9M52 88c-4-10-4-24-1-31M66 84c6-10 8-22 7-32M78 74c3-8 4-14 4-20"/>', 1],
    ['podium', '.prof-stats-grid', '255 196 44', ''],
    ['treapta1', '.prof-stat-card:nth-child(1)', '255 196 44', ''],
    ['treapta2', '.prof-stat-card:nth-child(2)', '57 217 138', ''],
    ['treapta3', '.prof-stat-card:nth-child(3)', '78 164 255', ''],
    ['stadion', '#stadionul-tau', '190 220 255', '<path d="M30 8h44v26H30zM52 34v58M34 92h36"/><path d="M39 17h4M50 17h4M61 17h4M39 25h4M50 25h4M61 25h4" stroke-width="5"/>', 1],
    ['vitrina', '.pf2-card:has(.pf2-showcase)', '255 190 70', '<path d="M34 12h40v20c0 14-9 24-20 24s-20-10-20-24zM34 18H20c0 14 6 20 16 21M74 18h14c0 14-6 20-16 21M54 56v18M40 86h28M44 74h20v12H44z"/>', 1],
    ['activitate', '.pf2-card', '255 122 50', '<path d="M60 4L28 52h22l-8 44 36-54H54z" stroke-width="3"/>', 1],
    ['placa', '.pf2-tile', '110 190 255', ''],
    ['setari', '.pf2-set,.prof-section-card', '150 172 215', '<circle cx="56" cy="46" r="13"/><circle cx="56" cy="46" r="28"/><path d="M56 6v12M56 74v12M16 46h12M84 46h12M28 18l9 9M75 65l9 9M84 18l-9 9M37 65l-9 9" stroke-width="6"/>', 1],
    ['stare', '.sf-state', '120 200 255', '', 1],
    ['insigna', '.badge-item,.th-card,.lab-sel-card,.gen-card', '110 190 255', ''],

    /* ferestre, intrare, abonament */
    ['intrare', '.auth-card', '78 164 255', ''],                                    // aspectul e în intrare.css
    ['premium', '#rg-up .rg-offer,#rg-up .rg-demo,#rg-up .rg-kpis', '255 204 40', ''],
    ['fereastra', '.modal-box,.confirm-ticket-box,.sf-sheet-box,.dss-modal-box,.prof-avatar-box,.prof-edit-box,.soc-pick-box,.msg-actions-box,.pv-container,.rg-dlg,#bhi-pop', '', '', 1],

    /* meniul din stânga și butoanele lui de jos */
    ['m-acasa', '.bottom-nav .nav-btn[data-page=home]', '34 211 255', ''],
    ['m-bilete', '.bottom-nav .nav-btn-center', '255 196 44', ''],
    ['m-lab', '.bottom-nav .nav-btn[data-page=lab]', '168 135 255', ''],
    ['m-sim', '.bottom-nav .nav-btn[data-page=match]', '57 217 138', ''],
    ['m-social', '.bottom-nav .nav-btn[data-page=social]', '236 110 210', ''],
    ['m-mesaje', '.bottom-nav .nav-btn[data-page=messages]', '45 212 220', ''],
    ['m-profil', '.bottom-nav .nav-btn[data-page=profile]', '90 160 255', ''],
    ['m-premium', '#sina-premium', '255 204 0', ''],
    ['m-mic', '.top-badges-btn,.lang-selector', '110 190 255', '']
  ];

  var css = '';
  R.forEach(function (r) {
    var c = r[2], fix = c && c.indexOf('var') !== 0, rgb = fix ? 'rgb(' + c.replace(/ /g, ',') + ')' : 'rgb(236,246,255)', regula = c ? '--alba:' + c + ';' : '';
    if (r[3]) regula += '--motiv:url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="' + rgb + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke-opacity=".42">' + r[3] + '</svg>') + '");';
    if (r[4] && fix && window.rgPodea) regula += '--pod:' + rgPodea(rgb, 'rgb(236,246,255)') + ';';
    if (regula) css += ':root [data-holo="' + r[0] + '"]{' + regula + '}';
  });
  var foaie = D.createElement('style'); foaie.id = 'holo-roluri'; foaie.textContent = css; D.head.appendChild(foaie);

  var cer = 0;
  function pune() {
    cer = 0;
    R.forEach(function (r) { var L = D.querySelectorAll(r[1]); for (var i = 0; i < L.length; i++) if (!L[i].dataset.holo) L[i].dataset.holo = r[0]; });
  }
  new MutationObserver(function (L) {                                               // numai la elemente noi: cifrele și cronometrele care se rescriu nu contează
    if (!cer && L.some(function (m) { return [].some.call(m.addedNodes, function (n) { return n.nodeType === 1 && n.className !== 'holo-val'; }); })) cer = setTimeout(pune, 50);
  }).observe(D.body, { childList: true, subtree: true });
  pune();

  /* tubul de lumină care coboară pe marginea meniului */
  var nav = D.getElementById('bottomNav');
  if (nav) { var tub = D.createElement('i'); tub.className = 'holo-tub'; tub.setAttribute('aria-hidden', 'true'); nav.appendChild(tub); }

  /* ── atingerea ── */
  var ZERO = 'perspective(900px) rotateX(0deg) rotateY(0deg) scale(1)', apasat = null;
  function opr() { return M.redus || localStorage.getItem('rgb_fx_level') === 'off'; }
  function inclinat(c, x, y, s) {                                                     // x, y între -0,5 și 0,5; cardurile mari se apleacă mai puțin
    var max = Math.max(2.2, Math.min(9, 2600 / Math.max(c.offsetWidth, c.offsetHeight, 1)));
    return 'perspective(900px) rotateX(' + (-y * 2 * max).toFixed(2) + 'deg) rotateY(' + (x * 2 * max).toFixed(2) + 'deg) scale(' + s + ')';
  }
  function punct(c, e) {
    var b = c.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    function t(v) { return Math.max(-.5, Math.min(.5, v)); }
    return { x: x, y: y, nx: t(x / (b.width || 1) - .5), ny: t(y / (b.height || 1) - .5) };
  }
  function val(c, p) {
    if (getComputedStyle(c).position === 'static') c.style.position = 'relative';
    var s = D.createElement('span'), i = D.createElement('i'); s.className = 'holo-val'; s.setAttribute('aria-hidden', 'true');
    if (c.scrollTop) s.style.translate = '0 ' + c.scrollTop + 'px';
    i.style.left = p.x + 'px'; i.style.top = p.y + 'px'; s.appendChild(i); c.appendChild(s);
    var a = i.animate([{ transform: 'scale(.08)', opacity: 1 }, { transform: 'scale(1)', opacity: 0 }], { duration: 750, easing: 'cubic-bezier(.2,.7,.3,1)' });
    a.onfinish = a.oncancel = function () { s.remove(); };
  }
  function lasa() {
    var a = apasat; if (!a) return; apasat = null;
    setTimeout(function () {                                                           // și la o atingere scurtă apucă să se vadă aplecarea
      a.c.animate([{ transform: a.t }, { transform: inclinat(a.c, -a.nx * .45, -a.ny * .45, 1.008), offset: .42 }, { transform: ZERO }], { duration: 520, easing: 'cubic-bezier(.25,.8,.3,1)', composite: 'add' });
      a.an.cancel();
    }, Math.max(0, 130 - (performance.now() - a.de)));
  }
  D.addEventListener('pointerdown', function (e) {
    lasa();
    if (opr() || (e.pointerType === 'mouse' && e.button !== 0) || !e.target.closest) return;
    var c = e.target.closest('[data-holo]'); if (!c) return;
    var p = punct(c, e), rol = c.dataset.holo, comanda = e.target.closest('input,select,textarea,button,a,label,[onclick],[role=button]');
    val(c, p);
    /* pe un buton sau câmp din card se aprinde doar lumina: comanda nu trebuie să fugă de sub deget */
    if ((comanda && comanda !== c && c.contains(comanda)) || rol === 'fereastra' || rol === 'intrare') return;
    var t = inclinat(c, p.nx, p.ny, .985);
    apasat = { c: c, t: t, nx: p.nx, ny: p.ny, de: performance.now(), an: c.animate([{ transform: ZERO }, { transform: t }], { duration: 130, easing: 'ease-out', fill: 'forwards', composite: 'add' }) };
  }, { passive: true });
  D.addEventListener('pointermove', function (e) {
    var a = apasat; if (!a) return; var p = punct(a.c, e); a.nx = p.nx; a.ny = p.ny; a.t = inclinat(a.c, p.nx, p.ny, .985);
    a.an.effect.setKeyframes([{ transform: a.t }, { transform: a.t }]);
  }, { passive: true });
  ['pointerup', 'pointercancel', 'dragstart'].forEach(function (n) { D.addEventListener(n, lasa, { passive: true }); });
  window.addEventListener('blur', lasa);
})();

/* calendar-neon.js — calendarul profitului, în stilul graficului. Aplicația desenează zilele; de aici vin luminile și caseta cu valori:
   • la o lună nouă zilele se aprind în ordine, cum se scrie curba
   • un impuls cu coadă trece prin zile până azi, aprinde ziua cu rezultat peste care trece și lasă unde la capăt
   • ziua de azi are far, cea mai slabă zi un inel roșu (cea mai bună o marchează aplicația)
   • mouse-ul, degetul și tasta Tab arată data, profitul zilei și câte bilete au fost
   „reduce motion” și efectele oprite din Profil lasă calendarul întreg, nemișcat. */
(function () {
  'use strict';
  var sec = document.getElementById('profit-calendar-section'), grid = document.getElementById('cal-grid');
  if (!sec || !grid || !window.MutationObserver) return;
  var H = document.documentElement, redus = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function el(t, k, p) { var x = document.createElement(t); if (k) x.className = k; if (p) p.appendChild(x); return x; }
  var scena = el('div', 'cal-scena'); grid.parentNode.insertBefore(scena, grid); scena.appendChild(grid);
  var fx = el('div', 'cal-fx', scena), mira = el('i', 'cal-mira', scena), info = el('div', 'cal-info', scena);
  var zi = el('span', 'cal-data', info), r1 = el('p', 'cal-suma', info), lP = el('span', '', r1), vP = el('b', '', r1), r2 = el('p', '', info), lB = el('span', '', r2), vB = el('b', '', r2);
  fx.setAttribute('aria-hidden', 'true'); mira.setAttribute('aria-hidden', 'true'); info.setAttribute('aria-live', 'polite'); info.setAttribute('data-no-i18n', '');

  var zile = [], serie = '', anim = [], deIntrat = false, tIntra = 0, tap = 0, latime = 0, vizibil = !window.IntersectionObserver, destul = vizibil;

  function T(x) { try { return I18N.tr(x); } catch (e) { return x; } }
  function limba() { try { return I18N.locale(); } catch (e) { return 'ro-RO'; } }
  function lim(v, a, b) { return v < a ? a : v > b ? b : v; }
  function bani(v) { var c = ''; try { c = getCurrency(); } catch (e) {} return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toLocaleString(limba(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ' + c; }
  function luna() { try { return { a: calDate.getFullYear(), l: calDate.getMonth() }; } catch (e) { return null; } }
  function dataZilei(m, d, lunga) { var s = new Date(m.a, m.l, d).toLocaleDateString(limba(), lunga ? { weekday: 'short', day: 'numeric', month: 'long' } : { day: 'numeric', month: 'long' }); return s.charAt(0).toLocaleUpperCase(limba()) + s.slice(1); }
  /* sumele pe zile, socotite la fel ca în calendarul aplicației */
  function sume(m) {
    var S = {};
    try {
      getCurrentBets().forEach(function (b) {
        if (b.status !== 'win' && b.status !== 'loss' && b.status !== 'cashout') return;
        var t = new Date(b.date || parseInt(b.id)); if (t.getFullYear() !== m.a || t.getMonth() !== m.l) return;
        var p = b.status === 'win' ? b.stake * b.odds - b.stake : b.status === 'loss' ? -b.stake : b.cashoutAmount - b.stake, d = t.getDate(), o = S[d] || (S[d] = { v: 0, n: 0 });
        o.v += +p || 0; o.n++;
      });
    } catch (e) { console.error('[calendar]', e); }
    return S;
  }
  function merge() {
    var n = null; try { n = localStorage.getItem('rgb_fx_level'); } catch (e) {}
    return !redus.matches && n !== 'off' && !!grid.animate && H.dataset.stare !== 'login' && !H.hasAttribute('data-schelet');
  }

  /* ───────── după fiecare desen al aplicației ───────── */
  function pregateste() {
    opreste(); ascunde(); clearTimeout(tIntra); grid.classList.remove('cal-intra');
    var m = luna(); if (!m) return;
    var S = sume(m), rau = null, minim = 0; zile = [];
    [].forEach.call(grid.querySelectorAll('.cal-cell:not(.empty)'), function (c, i) {
      var o = S[i + 1] || null, z = { c: c, d: i + 1, o: o }; zile.push(z); if (!o) return;
      c.classList.add('cal-are'); c.tabIndex = 0; c.setAttribute('role', 'img'); c.setAttribute('aria-label', dataZilei(m, z.d) + ': ' + bani(o.v));
      if (o.v < minim) { minim = o.v; rau = c; }
    });
    if (rau) rau.classList.add('cal-worst');
    var azi = grid.querySelector('.cal-today'); if (azi) el('i', 'cal-far', azi).setAttribute('aria-hidden', 'true');
    var s = m.a + '-' + m.l + '|' + zile.map(function (z) { return z.o ? z.d + ':' + z.o.v.toFixed(2) : ''; }).join('');
    if (s !== serie) { serie = s; deIntrat = true; }
    porneste();
  }
  function porneste() {
    if (!zile.length) return;
    if (!merge()) { opreste(); return; }
    if (deIntrat) { if (destul) { deIntrat = false; intra(); } return; }
    if (vizibil && !anim.length && !grid.classList.contains('cal-intra')) impuls();
  }
  function intra() {
    opreste(); grid.classList.add('cal-intra');
    clearTimeout(tIntra); tIntra = setTimeout(function () { grid.classList.remove('cal-intra'); porneste(); }, 600 + (zile.length + 7) * 24);
  }
  function opreste() {
    anim.forEach(function (a) { try { a.cancel(); } catch (e) {} }); anim = []; fx.textContent = '';
    [].forEach.call(grid.querySelectorAll('.cal-fulger'), function (x) { x.remove(); });
  }

  /* ───────── impulsul care trece prin zile ───────── */
  function la(x, y) { return 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)'; }
  function mijloc(c) { return [grid.offsetLeft + c.offsetLeft + c.offsetWidth / 2, grid.offsetTop + c.offsetTop + c.offsetHeight / 2]; }
  function impuls() {
    var ultim = -1, azi = -1;
    zile.forEach(function (z, i) { if (z.o) ultim = i; if (z.c.classList.contains('cal-today')) azi = i; });
    var capat = Math.max(ultim, azi); if (ultim < 0 || !zile[0].c.offsetWidth) return;              // lună fără rezultate sau pagină ascunsă

    var randuri = [], jum = zile[0].c.offsetWidth / 2, i, p, r;
    for (i = 0; i <= capat; i++) {
      p = mijloc(zile[i].c); r = randuri[randuri.length - 1];
      if (!r || Math.abs(r.y - p[1]) > 4) randuri.push(r = { y: p[1], x0: p[0] - jum, x1: p[0] + jum, z: [] });
      r.x1 = p[0] + jum; r.z.push({ z: zile[i], x: p[0] });
    }
    var total = randuri.reduce(function (s, r) { return s + r.x1 - r.x0; }, 0), mers = lim(total / 320, 2, 5.5), timp = mers + 2.6, F = mers / timp;
    var drum = [], vede = [{ opacity: 0, offset: 0 }], parcurs = 0, ciclu = { duration: timp * 1000, iterations: Infinity };
    randuri.forEach(function (r) {
      var s = parcurs / total * F, q = (parcurs + r.x1 - r.x0) / total * F, a = Math.min((q - s) * .2, .02);
      drum.push({ offset: s, transform: la(r.x0, r.y) }, { offset: q, transform: la(r.x1, r.y) });
      vede.push({ offset: s + a, opacity: 1 }, { offset: q - a, opacity: 1 }, { offset: q, opacity: 0 });
      /* ziua cu rezultat se aprinde când trece lumina peste ea */
      r.z.forEach(function (o) {
        if (!o.z.o) return;
        var t = (parcurs + o.x - r.x0) / total * F, f = el('i', 'cal-fulger', o.z.c);
        anim.push(f.animate([{ opacity: 0, offset: 0 }, { opacity: 0, offset: Math.max(0, t - .03) }, { opacity: 1, offset: t }, { opacity: 0, offset: Math.min(1, t + .15) }, { opacity: 0, offset: 1 }], ciclu));
      });
      parcurs += r.x1 - r.x0;
    });
    var fin = drum[drum.length - 1].transform; drum.push({ offset: 1, transform: fin }); vede.push({ opacity: 0, offset: 1 });
    for (i = 4; i >= 0; i--) {
      var c = el('i', 'cal-cometa', fx), t = { duration: ciclu.duration, iterations: Infinity, delay: i * 55 };
      c.style.setProperty('--m', (1 - i * .14).toFixed(2));
      anim.push(c.animate(drum, t), c.animate(vede.map(function (k) { return { offset: k.offset, opacity: k.opacity * (1 - i * .17) }; }), t));
    }
    /* la capăt: unde, ca sub ultimul bilet din grafic */
    var u = mijloc(zile[capat].c);
    [0, .07].forEach(function (d) {
      var w = el('i', 'cal-unda', fx); w.style.left = u[0].toFixed(1) + 'px'; w.style.top = u[1].toFixed(1) + 'px';
      anim.push(w.animate([{ opacity: 0, offset: 0, transform: 'scale(.15)' }, { opacity: 0, offset: F + d, transform: 'scale(.15)' }, { opacity: .9, offset: F + d + .02, transform: 'scale(.25)' }, { opacity: 0, offset: Math.min(1, F + d + .24), transform: 'scale(1.1)' }, { opacity: 0, offset: 1, transform: 'scale(1.1)' }], ciclu));
    });
    pauza();
  }
  function pauza() { anim.forEach(function (a) { if (!vizibil) a.pause(); else if (a.playState === 'paused') a.play(); }); }

  /* ───────── valorile zilei alese ───────── */
  function arata(c) {
    var z = zile.filter(function (x) { return x.c === c; })[0], m = luna(); if (!z || !z.o || !m) { ascunde(); return; }
    zi.textContent = dataZilei(m, z.d, true); lP.textContent = T('Profit'); vP.textContent = bani(z.o.v); lB.textContent = T('Bilete'); vB.textContent = z.o.n;
    info.className = 'cal-info ' + (z.o.v > 0 ? 'sus' : z.o.v < 0 ? 'jos' : '');
    var x = grid.offsetLeft + c.offsetLeft, y = grid.offsetTop + c.offsetTop, w = info.offsetWidth, h = info.offsetHeight, sus = y - h - 12;
    if (sus < -scena.offsetTop + 8) sus = y + c.offsetHeight + 12;
    info.style.translate = Math.round(lim(x + c.offsetWidth / 2 - w / 2, 0, Math.max(0, scena.clientWidth - w))) + 'px ' + Math.round(sus) + 'px';
    mira.style.translate = x + 'px ' + (y - 40) + 'px'; mira.style.width = c.offsetWidth + 'px'; mira.style.height = '40px';
    scena.classList.add('cal-arata');
  }
  function ascunde() { clearTimeout(tap); scena.classList.remove('cal-arata'); }
  function ziua(e) { return e.target.closest ? e.target.closest('.cal-cell') : null; }
  grid.addEventListener('pointerover', function (e) { if (e.pointerType === 'mouse') { var c = ziua(e); if (c) arata(c); else ascunde(); } });
  grid.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') ascunde(); });
  grid.addEventListener('click', function (e) { var c = ziua(e); if (!c) return; arata(c); if (e.pointerType !== 'mouse') tap = setTimeout(ascunde, 4200); });
  grid.addEventListener('focusin', function (e) { var c = ziua(e); if (c) arata(c); });
  grid.addEventListener('focusout', ascunde);
  grid.addEventListener('keydown', function (e) { if (e.key === 'Escape') ascunde(); });

  /* ───────── când se pornește și când se oprește ───────── */
  new MutationObserver(pregateste).observe(grid, { childList: true });
  new MutationObserver(function () { opreste(); porneste(); }).observe(H, { attributes: true, attributeFilter: ['data-stare', 'data-schelet', 'data-fara-efecte'] });
  if (redus.addEventListener) redus.addEventListener('change', function () { opreste(); porneste(); });
  if (window.ResizeObserver) new ResizeObserver(function () { var w = scena.clientWidth; if (w === latime) return; latime = w; ascunde(); opreste(); porneste(); }).observe(scena);
  if (window.IntersectionObserver) new IntersectionObserver(function (L) { var x = L[L.length - 1]; vizibil = x.isIntersecting; destul = x.intersectionRatio >= .25; pauza(); porneste(); }, { threshold: [0, .25] }).observe(scena);
  if (grid.children.length) pregateste();
})();

/* sport-cards.js — biletul: rândurile de pe prima pagină și cardul cu cotor din pagina Bilete.
   Butoanele cheamă funcțiile aplicației (changeStatus, cashoutBet, makeStatusPending, deleteBet, openShareModal), deci regulile, XP-ul și sincronizarea nu se schimbă. */
(function () {
  'use strict';
  var E = function (tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
  var ST = { pending: ['În așteptare', 'p'], win: ['Câștigat', 'w'], loss: ['Pierdut', 'l'], cashout: ['Retras', 'g'] };
  var IC = { football: 'fa-futbol', tennis: 'fa-table-tennis-paddle-ball', basketball: 'fa-basketball', other: 'fa-gamepad' };
  function data(b) { if (!b.date) return ''; var d = new Date(b.date), azi = new Date(); if (isNaN(d)) return ''; return d.toLocaleDateString(I18N.locale(), d.getFullYear() === azi.getFullYear() ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' }); }
  function tip(b) { var n = b.events && b.events.length || 1; return n > 1 ? rgF('bilet combinat, {} selecții', n) : 'bilet simplu'; }
  function nume(b) { return b.events && b.events.length ? b.events.map(function (e) { return e.name; }).filter(function (x, i, a) { return x && a.indexOf(x) === i; }).join(', ') : b.name || t('ticket'); }
  function buton(cls, ic, txt, f, doarSemn) { var b = E('button', cls); b.type = 'button'; b.innerHTML = '<i class="fa-solid ' + ic + '" aria-hidden="true"></i>'; if (doarSemn) { b.title = txt; b.setAttribute('aria-label', txt); } else { b.appendChild(E('span', '', txt)); b.title = txt; } b.onclick = function (e) { e.stopPropagation(); f(); }; return b; }
  function decide(b, scurt) {
    var d = E('div', 'decide');
    d.append(buton('dec dec-w', 'fa-check', 'Câștigat', function () { changeStatus(b.id, 'win'); }), buton('dec dec-l', 'fa-xmark', 'Pierdut', function () { changeStatus(b.id, 'loss'); }), buton('dec dec-g', 'fa-hand-holding-dollar', 'Cashout', function () { cashoutBet(b.id); }, scurt));
    return d;
  }

  /* ── prima pagină: cele mai recente bilete nedecise, cu decizia la un clic ── */
  window.rgAsteptare = function () {
    var L = document.getElementById('lista-asteptare'); if (!L) return;
    var p = getCurrentBets().filter(function (b) { return b.status === 'pending'; }).sort(function (a, b) { return b.id - a.id; });
    L.innerHTML = '';
    if (!p.length) {
      var g = E('div', 'gol'), nou = !getCurrentBets().length;
      g.append(E('p', '', nou ? 'Primul tău bilet pornește graficul și statisticile.' : 'Nu ai bilete în așteptare.'), buton('main-btn', 'fa-plus', 'Adaugă un bilet', function () { navigateTo('addbet', null); })); L.appendChild(g); return;
    }
    p.slice(0, 4).forEach(function (b) {
      var r = E('div', 'rg-rand'), m = E('i', 'fa-solid ' + (IC[b.sport] || IC.football) + ' sport'), n = E('div', 'despre'), h = E('b', 'meci', nume(b)), dt = data(b);
      m.setAttribute('aria-hidden', 'true'); h.title = h.textContent; n.append(h, E('span', '', tip(b))); if (dt) n.lastChild.after(E('span', 'cand', dt));
      var c = E('span', 'cota', rgN(b.odds, 2)), s = E('span', 'miza', rgN(b.stake) + ' ' + getCurrency()); r.append(m, n, c, s, decide(b, true)); L.appendChild(r);
    });
    if (p.length > 4) { var x = E('p', 'rest', rgF('și încă {} în așteptare', p.length - 4)); L.appendChild(x); }
  };

  /* ── pagina Bilete: bilet cu cotor perforat; starea se vede în margine, în text și în cifra câștigului ── */
  window.rgTicketCard = function (b, citit) {
    var s = ST[b.status] || ST.pending, cur = getCurrency(), c = E('article', 'rg-bilet st-' + s[1]), k = E('div', 'corp'), z = E('div', 'cotor'); c.dataset.id = b.id;
    var h = E('header'); h.append(E('span', 'stare', s[0]), E('span', 'tip', tip(b)), E('time', '', data(b)));
    var nv = Math.min(5, parseInt(b.confidence) || 0); if (nv) { var st = E('span', 'stele'); st.setAttribute('role', 'img'); st.title = rgF('Încredere: {} din 5', nv); st.setAttribute('aria-label', st.title); for (var i = 0; i < 5; i++) st.appendChild(E('i', 'fa-solid fa-star' + (i < nv ? ' on' : ''))); h.appendChild(st); }
    var ev = b.events && b.events.length ? b.events : [{ name: b.name || t('ticket'), odds: b.odds }], U = E('ul', 'meciuri'), ant = '';
    ev.forEach(function (e) {
      var li = E('li'), st2 = E('div', 'despre'); if (e.name !== ant) { st2.appendChild(E('b', 'meci', e.name)); var loc = [e.league, e.time].filter(Boolean).join(', '); if (loc) st2.appendChild(E('span', 'meci', loc)); } else li.className = 'acelasi'; ant = e.name;
      li.append(st2, E('span', 'prono meci', e.market || 'Pronostic'), E('span', 'cota', rgN(e.odds, 2))); if (!e.market) li.children[1].classList.remove('meci'); U.appendChild(li);
    });
    var a = E('div', 'fapte');
    if (b.status === 'pending') a.appendChild(decide(b)); else a.appendChild(buton('fapta undo-btn', 'fa-rotate-left', 'Readu în așteptare', function () { makeStatusPending(b.id); }));
    var d = E('div', 'unelte'); if (b.photo) d.appendChild(buton('fapta', 'fa-image', 'Poza biletului', function () { viewFullImage(b.photo); }, true));
    d.append(buton('fapta ticket-share-btn', 'fa-share-nodes', 'Distribuie biletul', function () { if (window.openShareModal) openShareModal(String(b.id)); }, true), buton('fapta ticket-del-btn', 'fa-trash-can', 'Șterge biletul', function () { deleteBet(b.id); }, true)); a.appendChild(d);
    k.append(h, U, a);
    var cs = b.status === 'cashout' ? +b.cashoutAmount || 0 : b.status === 'loss' ? 0 : b.stake * b.odds, castig = E('dd', b.status === 'loss' ? 'neg' : b.status === 'pending' ? '' : 'pos', rgN(cs, 2) + ' ' + cur);
    var dl = E('dl'); dl.append(E('dt', '', 'Miză'), E('dd', '', rgN(b.stake) + ' ' + cur), E('dt', '', b.status === 'pending' ? 'Câștig posibil' : 'Încasat'), castig);
    z.append(E('span', 'cota-mare', rgN(b.odds, 2)), E('span', 'eticheta', 'Cota totală'), dl); c.append(k, z); if (citit) a.remove(); return c;
  };
  /* același bilet, doar de citit, în postările din Social */
  window.rgTicketHtml = function (t) { return rgTicketCard(Object.assign({ id: 0, date: '' }, t, { odds: parseFloat(t.odds) || 0, stake: parseFloat(t.stake) || 0 }), true).outerHTML; };
})();

/* dialoguri.js — întrebările și confirmările apar în pagină, nu în ferestrele browserului.
   Funcțiile aplicației rămân neschimbate: își primesc răspunsul prin prompt/confirm, ca pe telefon, dar întrebarea o pune acest dialog. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, deschis = null;
  function E(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; }

  /* o = { titlu, text, campuri: [{ nume, eticheta, tip, valoare, sufix }], da, pericol, verifica(valori) → mesaj } → Promise cu valorile, sau null la renunțare */
  window.rgDialog = function (o) {
    if (deschis) deschis(null);
    return new Promise(function (r) {
      var d = E('dialog', 'rg-dlg'), f = E('form'), h = E('h2', '', o.titlu), er = E('p', 'eroare'), jos = E('div', 'jos'), nu = E('button', 'cts-btn cts-btn-cancel', o.nu || 'Anulează'), da = E('button', 'cts-btn cts-btn-confirm' + (o.pericol ? ' pericol' : ''), o.da), inp = {};
      f.method = 'dialog'; f.noValidate = true; h.id = 'rg-dlg-t'; d.setAttribute('aria-labelledby', h.id); nu.type = 'button'; er.hidden = true; er.setAttribute('role', 'alert'); f.appendChild(h);
      if (o.text) String(o.text).split(/\n+/).forEach(function (p) { f.appendChild(E('p', 'text', p)); });
      (o.campuri || []).forEach(function (c) {
        var l = E('label', 'camp'), w = E('span', 'cu-sufix'), i = inp[c.nume] = E('input'); l.appendChild(E('span', 'et', c.eticheta)); i.type = c.tip || 'text'; i.value = c.valoare || ''; i.autocomplete = 'off';
        if (c.tip === 'number') { i.step = 'any'; i.min = 0; i.inputMode = 'decimal'; } else i.maxLength = 40;
        w.appendChild(i); if (c.sufix) { var s = E('i', '', c.sufix); s.setAttribute('data-no-i18n', ''); w.appendChild(s); } l.appendChild(w); f.appendChild(l);
      });
      jos.append(nu, da); f.append(er, jos); d.appendChild(f); document.body.appendChild(d);
      var gata = function (v) { if (!deschis) return; deschis = null; d.classList.add('pleaca'); setTimeout(function () { if (d.open) d.close(); d.remove(); }, 140); r(v); };
      deschis = gata;
      nu.onclick = function () { gata(null); }; d.addEventListener('cancel', function (e) { e.preventDefault(); gata(null); });
      d.addEventListener('pointerdown', function (e) { if (e.target === d) gata(null); });
      f.addEventListener('submit', function (e) {
        e.preventDefault(); var v = {}; Object.keys(inp).forEach(function (k) { v[k] = inp[k].value.trim(); });
        var m = o.verifica ? o.verifica(v) : ''; if (m) { er.textContent = m; er.hidden = false; var p = Object.keys(inp)[0]; if (p) inp[p].focus(); return; }
        gata(v);
      });
      d.showModal(); var p = Object.keys(inp)[0]; if (p) inp[p].select(); else (o.pericol ? nu : da).focus();
    });
  };

  /* f rulează cu prompt sau confirm înlocuite de răspunsul deja primit */
  function cu(nume, val, f) { var v = window[nume]; window[nume] = function () { return typeof val === 'function' ? val.apply(null, arguments) : val; }; try { return f(); } finally { window[nume] = v; } }

  var incaseaza = window.cashoutBet, retrage = window.globalCashoutReset, portofoliu = window.createNewPortfolio;
  window.cashoutBet = function (id) {
    var b = bets.find(function (x) { return x.id === id; }), c = getCurrency(); if (!b) return;
    rgDialog({ titlu: 'Cât ai încasat?', text: rgF('Miză {}, câștig posibil {}', rgN(b.stake) + ' ' + c, rgN(b.stake * b.odds, 2) + ' ' + c), da: 'Închide biletul',
      campuri: [{ nume: 'suma', eticheta: 'Suma încasată', tip: 'number', sufix: c }], verifica: function (v) { var s = parseFloat(v.suma); return !(s > 0) ? 'Scrie o sumă mai mare decât zero.' : s > Math.round(b.stake * b.odds * 100) / 100 ? 'Suma nu poate depăși câștigul posibil.' : ''; }
    }).then(function (v) { if (v) cu('prompt', v.suma, function () { incaseaza(id); }); });
  };
  window.globalCashoutReset = function () {
    rgDialog({ titlu: 'Retragi profitul?', text: 'Profitul afișat pornește din nou de la zero, iar banca de start devine 0. Biletele rămân în istoric.', da: 'Retrage' })
      .then(function (v) { if (v) cu('alert', undefined, retrage); });
  };
  window.createNewPortfolio = function () {
    $('portfolioSelect').value = currentPortfolioId;
    rgDialog({ titlu: 'Portofoliu nou', da: 'Creează', campuri: [{ nume: 'nume', eticheta: 'Numele portofoliului' }, { nume: 'banca', eticheta: 'Banca de start', tip: 'number', valoare: '1000', sufix: getCurrency() }],
      verifica: function (v) {
        var n = v.nume.toLowerCase(); if (!n) return 'Dă-i un nume portofoliului.';
        if (portfolios.some(function (x) { return String(x.name).trim().toLowerCase() === n; })) return 'Ai deja un portofoliu cu acest nume.';
        return parseFloat(v.banca) < 0 ? 'Scrie o sumă mai mare decât zero.' : '';
      }
    }).then(function (v) { if (!v) return; var r = [v.nume, v.banca || '1000']; cu('prompt', function () { return r.shift(); }, portofoliu); });
  };
  /* ștergerea unui bilet sau a unei postări: prima propoziție e întrebarea, restul spune ce urmează */
  window.rgAskConfirm = function (m) {
    var i = m.indexOf('?'), ro = document.documentElement.lang === 'ro';
    return rgDialog({ titlu: i > 0 ? m.slice(0, i + 1) : m, text: i > 0 ? m.slice(i + 1).trim() : '', da: ro ? 'Șterge' : 'Delete', pericol: true }).then(function (v) { return !!v; });
  };
  /* funcțiile care întreabă prin confirm(): aflăm întrebarea, o punem aici, apoi le chemăm din nou cu răspunsul „da” */
  function confirmat(nume, titlu, da) {
    var o = window[nume]; if (typeof o !== 'function' || o._dlg) return;
    var w = function () {
      var t = this, a = arguments, m = ''; cu('confirm', function (x) { m = String(x); return false; }, function () { return o.apply(t, a); });
      if (m) rgDialog({ titlu: titlu, text: m, da: da, pericol: true }).then(function (v) { if (v) cu('confirm', true, function () { o.apply(t, a); }); });
    };
    w._dlg = true; window[nume] = w;
  }
  window.addEventListener('load', function () { setTimeout(function () { confirmat('authConfirmDeleteAccount', 'Șterge contul', 'Șterge contul'); }, 1800); });

  /* mesajele de eroare ale formularelor apar jos pe ecran și duc cursorul în câmpul cu problema */
  var vechi = window.alert;
  window.alert = function (m) {
    if (typeof showMsgToast !== 'function') return vechi.call(window, m); m = String(m); showMsgToast(m, 'error');
    var c = m === t('err_stake') ? 'stake' : m === t('err_odds') ? 'event-odds' : m === t('err_event') ? 'event-name' : ''; if (c) $(c).focus();
  };
  /* confirmarea biletului: sumele în moneda contului, scrise ca în restul paginii */
  var cere = window.requestPlaceTicket;
  window.requestPlaceTicket = function () {
    cere.apply(this, arguments); var c = ' ' + getCurrency(); if ($('confirm-ticket-modal').style.display !== 'flex') return;
    $('ctsOdds').textContent = rgN(parseFloat($('ctsOdds').textContent), 2); ['ctsStake', 'ctsPayout'].forEach(function (i) { $(i).textContent = rgN(parseFloat($(i).textContent), 2) + c; });
  };
})();

/* auth-continuity.js — conectarea și contul sunt două stări ale aceleiași pagini (data-stare pe <html>).
   • conectarea: datele se schimbă pe loc, fără reîncărcare; cardul de conectare devine cartela jucătorului (View Transitions)
   • după conectare rămâi pe pagina și în locul de unde ai plecat; intenția e legată de tab și expiră în 30 de minute
   • deconectarea: se închid ascultările din Firebase, se golesc cheile comune ale contului, apoi pagina pornește de la zero,
     deci nimic din memorie nu poate ajunge la contul următor. Datele salvate ale contului rămân în spațiul lui (user-data.js). */
(function () {
  'use strict';
  var H = document.documentElement, $ = function (id) { return document.getElementById(id); };
  var get = function (k) { return localStorage.getItem(k); };
  function run(f) { try { if (typeof f === 'function') return f.apply(null, [].slice.call(arguments, 1)); } catch (e) { console.error('[cont]', e); } }
  var user = function () { return typeof getCurrentUser === 'function' ? getCurrentUser() : null; };

  /* ── redesenare completă din datele contului curent (aceiași pași ca la pornirea aplicației) ── */
  window.rgWebHydrate = function () {
    try { portfolios = JSON.parse(get('rgb_portfolios') || '[]') || []; } catch (e) { portfolios = []; }
    try { bets = JSON.parse(get('rgb_bets') || '[]') || []; } catch (e) { bets = []; }
    currentPortfolioId = get('rgb_current_portfolio') || 'default';
    chartRange = get('rgb_chart_range') || 'all'; currentFilter = 'all'; currentSportFilter = 'all'; currentPagPage = 1; calDate = new Date();
    document.querySelectorAll('#page-addbet .filter-btn').forEach(function (b) { b.classList.toggle('active', b.dataset.filter === 'all' || b.dataset.sport === 'all'); });
    run(runDataMigrations); run(initPortfolios); run(window.applyThemeById, get('rgb_theme') || 'neon');
    var pt = get('rgb_profile_theme'); if (window.profileSeason) run(window.profileSeason.apply, pt === 'male' || pt === 'female' ? pt : 'none');
    run(window.initQuests); run(window.render); run(window.updateXPUI);
    var pag = document.body.getAttribute('data-page'), f = { social: window.buildSocialPage, messages: window.buildMessagesPage, profile: window.buildProfilePage }[pag];
    if (f) run(f, pag === 'profile' ? true : undefined);
    if (window.rgCartela) run(window.rgCartela);
  };

  /* ── intenția dinainte de conectare ── */
  var IK = 'rg_intentie';
  var intentie = {
    pune: function (o) { try { o.la = Date.now(); sessionStorage.setItem(IK, JSON.stringify(o)); } catch (e) {} },
    ia: function () { var o = null; try { o = JSON.parse(sessionStorage.getItem(IK) || 'null'); sessionStorage.removeItem(IK); } catch (e) {} return o && Date.now() - o.la < 18e5 ? o : null; },
    uita: function () { try { sessionStorage.removeItem(IK); } catch (e) {} }
  };
  window.rgIntentie = intentie;

  /* ── trecerea dintre stări ── */
  var redus = function () { return !window.rgMotion || rgMotion.redus; };
  function trece(stare, schimba) {
    if (H.dataset.stare === stare && !schimba) return Promise.resolve();
    var f = function () { H.dataset.stare = stare; run(schimba); window.dispatchEvent(new CustomEvent('rg-stare', { detail: stare })); };
    if (!document.startViewTransition || document.hidden || redus()) { f(); return Promise.resolve(); }
    H.dataset.trece = stare; window.dispatchEvent(new CustomEvent('rg-trece', { detail: stare }));
    var t = document.startViewTransition(f), gata = function () { delete H.dataset.trece; window.dispatchEvent(new CustomEvent('rg-trecut', { detail: stare })); };
    t.finished.then(gata, gata); t.ready.catch(function () {}); return t.updateCallbackDone.catch(function () {});
  }

  /* ecranul de conectare se arată și se ascunde numai prin data-stare; funcțiile aplicației rămân punctele de intrare */
  function inveleste() {
    window.authShowScreen = function () {
      if (H.dataset.stare === 'login') return;
      var o = intentie.ia() || {}; o.pagina = o.pagina || document.body.getAttribute('data-page') || 'home'; o.y = o.y === undefined ? scrollY : o.y; intentie.pune(o);
      motiv(true);
      trece('login', function () { var s = $('auth-screen'); s.classList.remove('hiding'); s.style.display = ''; scrollTo({ top: 0, behavior: 'instant' }); });
      setTimeout(function () { var i = $('login-user'); if (i && rgMotion.activ) i.focus({ preventScroll: true }); }, 700);
    };
    window.authSkip = function () { if (rgAge.cere()) intrat(true); };
    if (typeof window.authStartSession === 'function' && !window.authStartSession._ac) {
      var o = window.authStartSession, w = function () {
        if (!rgAge.cere()) return;
        var fara = !(get('rgb_bets') || '').length, r = o.apply(this, arguments);
        var s = $('auth-screen'); if (s) s.classList.remove('hiding');
        if (!(JSON.parse(get('rgb_bets') || '[]') || []).length && fara && !window.__rgNewUser) schelet(true);
        if (H.dataset.stare === 'login') setTimeout(function () { intrat(false); }, 0);          // după ce shell.js termină de scris contul
        return r;
      };
      w._ac = true; window.authStartSession = w;
    }
    if (typeof window.authLogout === 'function' && !window.authLogout._ac) {
      var l = window.authLogout, wl = function () { return iesi(l, this); }; wl._ac = true; window.authLogout = wl;
    }
  }
  /* cine ajunge aici în mijlocul unei acțiuni află că nu o pierde */
  function motiv(on) {
    var c = document.querySelector('.auth-card'), m = c.querySelector('.auth-motiv'); if (m) m.remove(); if (!on || user()) return;
    m = document.createElement('p'); m.className = 'auth-motiv'; m.textContent = 'Conectează-te și continui exact de unde ai rămas.'; c.prepend(m);
  }
  /* conversația, aprecierea, comentariul sau postarea cerute fără cont duc la conectare, apoi înapoi în același loc */
  function cerCont() {
    var oc = window.openConversation, tm = window.showMsgToast;
    if (typeof oc === 'function' && !oc._ac) { window.openConversation = function (n) { if (!user()) { intentie.pune({ pagina: 'messages', y: 0, dupa: { conversatie: n } }); return authShowScreen(); } return oc.apply(this, arguments); }; window.openConversation._ac = true; }
    if (typeof tm === 'function' && !tm._ac) { window.showMsgToast = function (m) { if (!user() && H.dataset.stare === 'cont' && /^\W*(Autentifică-te|Please log in|Trebuie să fii logat|Login required)/.test(m)) return authShowScreen(); return tm.apply(this, arguments); }; window.showMsgToast._ac = true; }
  }
  function intrat(vizitator) {
    var o = intentie.ia() || {}, pag = o.pagina || 'home';
    if (vizitator && !user() && (pag === 'messages' || pag === 'profile')) pag = 'home';
    trece('cont', function () {
      var s = $('auth-screen'); if (s) s.style.display = '';
      if (window.rgCartela) rgCartela();
      if (pag !== document.body.getAttribute('data-page') && typeof navigateTo === 'function') navigateTo(pag, null);
      scrollTo({ top: o.y && pag === o.pagina ? o.y : 0, behavior: 'instant' });
    }).then(function () { if (!vizitator && o.dupa) deschide(o.dupa); });
  }
  /* reia acțiunea întreruptă: conversația sau biletul deschis înainte de conectare */
  function deschide(d) {
    setTimeout(function () {
      if (d.conversatie && typeof openConversation === 'function') openConversation(d.conversatie);
      else if (d.profil && typeof viewUserProfile === 'function') viewUserProfile(d.profil);
    }, 650);
  }

  /* ── schelet: cât vin datele contului din Firebase, cardurile au forma finală, fără zerouri false ── */
  var scT = 0;
  function schelet(on) {
    clearTimeout(scT);
    if (on) { H.dataset.schelet = ''; scT = setTimeout(function () { schelet(false); }, 12000); }
    else if ('schelet' in H.dataset) { delete H.dataset.schelet; if (window.rgCartela) rgCartela(); }
  }
  window.addEventListener('rg-cloud-sync', function () { schelet(false); });
  window.addEventListener('offline', function () { schelet(false); });

  /* ── deconectarea ── */
  function inchideAscultari() {
    try { [_msgUnsub, _typingUnsub, _partnerPresenceUnsub, _inboxUnsub].forEach(function (u) { if (u) try { u(); } catch (e) {} }); _msgUnsub = _typingUnsub = _partnerPresenceUnsub = _inboxUnsub = null; } catch (e) {}
    try { FR.unsubs.forEach(function (u) { try { u(); } catch (e) {} }); FR.unsubs = []; } catch (e) {}
    try { if (_feedUnsub) { _feedUnsub(); _feedUnsub = null; } } catch (e) {}
  }
  /* cheile comune care descriu contul: tema și fundalul merg în spațiul lui (revin la următoarea conectare), emailul dispare din lista locală */
  var sters = '';
  function curata(nume) {
    var u = String(nume || '').toLowerCase(), p = 'rgd_u_' + u + '_d_';
    if (u && sters === u) {                                       // cont șters definitiv: nu rămâne nimic nici în browser
      Object.keys(localStorage).forEach(function (k) { if (k.indexOf('rgd_u_' + u + '_') === 0) localStorage.removeItem(k); });
      ['rgb_users_db', 'rgd_users'].forEach(function (k) { try { var d = JSON.parse(get(k) || '{}'); Object.keys(d).forEach(function (n) { if (n.toLowerCase() === u) delete d[n]; }); localStorage.setItem(k, JSON.stringify(d)); } catch (e) {} });
      u = '';
    }
    ['rgb_theme', 'rgb_wallpaper_mode'].forEach(function (k) { var v = get(k); if (v !== null && u) localStorage.setItem(p + k, v); localStorage.removeItem(k); });
    ['rgb_users_db', 'rgd_users'].forEach(function (k) {
      try { var d = JSON.parse(get(k) || '{}'); Object.keys(d).forEach(function (n) { if (d[n]) delete d[n].email; }); localStorage.setItem(k, JSON.stringify(d)); } catch (e) {}
    });
    ['rgb_avatar', 'rgb_social_stats'].forEach(function (k) { localStorage.removeItem(k); });
    intentie.uita();
  }
  if (typeof window.rgWipeLocalUserData === 'function') { var golire = window.rgWipeLocalUserData; window.rgWipeLocalUserData = function (n) { sters = String(n || '').toLowerCase(); return golire.apply(this, arguments); }; }
  async function iesi(orig, ctx) {
    var u = user(), nume = u && u.username; if (H.dataset.trece === 'iesire') return;
    H.dataset.trece = 'iesire';
    inchideAscultari();
    try { await orig.call(ctx); } catch (e) { console.warn('[cont] deconectare:', e); }
    /* învelișul din identity.js închide sesiunea cloud imediat după; îi lăsăm timp, apoi pornim curat */
    try { if (window.rgIdentityLogout) await Promise.race([rgIdentityLogout(), new Promise(function (r) { setTimeout(r, 1500); })]); } catch (e) {}
    curata(nume);
    location.replace(location.pathname);
  }

  window.addEventListener('load', function () { setTimeout(inveleste, 1750); });     // după învelișurile puse de user-data.js, identity.js și shell.js
  inveleste(); cerCont(); window.addEventListener('load', cerCont);
})();

/* intrare.js — tabela de arenă de la conectare: straturile ei (aspectul e în intrare.css), sportul ales și mingea care înaintează spre poartă.
   Totul e decor (aria-hidden): câmpurile, mesajele și butoanele sunt cele ale aplicației, neatinse. */
(function () {
  'use strict';
  var C = document.querySelector('.auth-card'); if (!C) return;
  var $ = function (id) { return document.getElementById(id); };
  var svg = function (w, h, d) { return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" fill="none" stroke="#fff" ' + d) + '")'; };
  var linii = function (d) { return svg(300, 400, 'stroke-width="1.6" stroke-opacity=".10"><rect x="4" y="4" width="292" height="392"/>' + d + '</svg>'); };
  var poarta = svg(38, 27, 'stroke-width="1"><path stroke-opacity=".5" d="M8 3v24M13 3v24M18 3v24M23 3v24M28 3v24M3 8h32M3 13h32M3 18h32M3 23h32"/><path stroke-width="3" d="M2 27V2h34v25"/></svg>');
  var plasa = svg(38, 27, 'stroke-width="1"><path stroke-opacity=".6" d="M8 7v13M13 7v13M18 7v13M23 7v13M28 7v13M4 11h30M4 15h30M4 20h30"/><path stroke-width="3" d="M3 27V3M35 27V3"/><path stroke-width="2.4" d="M3 6h32"/></svg>');
  var cos = svg(38, 27, 'stroke-width="2"><rect x="4" y="1" width="30" height="16" rx="1"/><path stroke-width="1.4" d="M13 6h12v8H13z"/><path stroke="#ff7a2a" stroke-width="2.6" d="M11 16h16"/><path stroke-width="1.1" d="M12 17l3 9h8l3-9M16 17l5 9M22 17l-5 9"/></svg>');
  /* sporturile de pe raft, în ordinea rândurilor din sporturi.webp și terenuri.webp: lumina, liniile terenului și ținta */
  var SPORT = [
    ['70 235 150', linii('<path d="M4 200h292M75 4v60h150V4M75 396v-60h150v60M115 4v22h70V4M115 396v-22h70v22"/><circle cx="150" cy="200" r="44"/>'), poarta],
    ['255 140 50', linii('<path d="M4 200h292M108 4v92h84V4M108 396v-92h84v92M30 4v42a120 118 0 0 0 240 0V4M30 396v-42a120 118 0 0 1 240 0v42"/><circle cx="150" cy="200" r="34"/>'), cos],
    ['200 240 60', linii('<path d="M4 200h292M44 4v392M256 4v392M44 112h212M44 288h212M150 112v176"/>'), plasa],
    ['178 140 255', linii('<path d="M4 200h292M4 134h292M4 266h292"/>'), plasa],
    ['90 205 255', linii('<path d="M4 200h292M4 140h292M4 260h292M4 40h292M4 360h292"/><circle cx="150" cy="200" r="36"/><circle cx="76" cy="88" r="30"/><circle cx="224" cy="88" r="30"/><circle cx="76" cy="312" r="30"/><circle cx="224" cy="312" r="30"/>'), poarta]
  ];
  var A = document.createElement('div'); A.className = 'ac'; A.setAttribute('aria-hidden', 'true');
  A.innerHTML = '<i class="ac-balta"></i><i class="ac-umbra"></i><i class="ac-canal"><b></b></i><i class="ac-ecran"></i>' +
    '<i class="ac-aer"><i class="ac-con"></i><i class="ac-con"></i><i class="ac-praf"></i><i class="ac-scan"></i><i class="ac-luz"></i></i><i class="ac-rama"></i><i class="ac-halo"></i>' +
    '<span class="ac-raft">' + SPORT.map(function (_, i) { return '<i class="ac-sport" data-s="' + i + '" style="--i:' + i + '"><b></b></i>'; }).join('') + '</span>' +
    '<span class="ac-teren"><i class="ac-poarta"></i><i class="ac-drum"><i class="ac-minge"><b></b></i></i></span>';
  C.prepend(A);

  /* sportul ales: la clic pe o minge; până atinge cineva formularul, se schimbă singur */
  var raft = A.querySelector('.ac-raft'), teren = A.querySelector('.ac-teren'), locuri = raft.children, ales = 0, ceas = 0;
  function alege(i) {
    ales = i; C.style.setProperty('--sp', SPORT[i][0]); A.style.setProperty('--s', i); A.style.setProperty('--linii', SPORT[i][1]); A.style.setProperty('--poarta', SPORT[i][2]);
    for (var k = 0; k < locuri.length; k++) locuri[k].classList.toggle('ales', k === i);
  }
  function opreste() { clearInterval(ceas); ceas = -1; }
  function porneste() { if (!ceas) ceas = setInterval(function () { if (!document.hidden && fx() && document.documentElement.dataset.stare === 'login') alege((ales + 1) % SPORT.length); }, 7000); }
  raft.addEventListener('click', function (e) { var l = e.target.closest('.ac-sport'); if (l) { opreste(); alege(+l.dataset.s); } });
  C.addEventListener('focusin', opreste); C.addEventListener('pointerdown', opreste);
  alege(0); porneste();

  /* ce înseamnă „completat” pentru fiecare câmp; e doar un semn vizual, verificarea adevărată o face aplicația */
  var email = function (v) { return /^\S+@\S+\.\S{2,}$/.test(v.trim()); }, plin = function (n) { return function (v) { return v.trim().length >= n; }; };
  var PASI = {
    'panel-login': [['login-user', email], ['login-pass', plin(1)], ['login-tc']],
    'panel-register': [['reg-username', plin(3)], ['reg-email', email], ['reg-pass', plin(6)], ['reg-pass2', function (v) { return v.length > 5 && v === $('reg-pass').value; }], ['reg-tc']],
    'panel-forgot': [['forgot-email', email]]
  };
  var cer = 0, panou = '', linie = A.querySelector('.ac-scan');
  function fx() { return !rgMotion.redus && localStorage.getItem('rgb_fx_level') !== 'off'; }
  function socoteste() {
    cer = 0; var p = C.querySelector('.auth-panel.active'), L = p && PASI[p.id]; if (!L) return;
    var n = L.filter(function (x) { var e = $(x[0]); return e && (x[1] ? x[1](e.value) : e.checked); }).length;
    A.style.setProperty('--p', (n / L.length).toFixed(3)); C.classList.toggle('ac-gol', n === L.length);
    if (panou && panou !== p.id && fx()) linie.animate([{ transform: 'translate3d(0,-90px,0)', opacity: 1 }, { transform: 'translate3d(0,' + C.offsetHeight + 'px,0)', opacity: .7 }], { duration: 700, easing: 'cubic-bezier(.4,0,.3,1)' });
    panou = p.id;
  }
  function curand() { if (!cer) cer = setTimeout(socoteste, 30); }
  ['input', 'change', 'focusout'].forEach(function (n) { C.addEventListener(n, curand); });
  var panouri = new MutationObserver(curand); C.querySelectorAll('.auth-panel').forEach(function (p) { panouri.observe(p, { attributes: true, attributeFilter: ['class'] }); });
  new MutationObserver(curand).observe(C, { childList: true });
  window.addEventListener('rg-stare', curand); window.addEventListener('load', function () { setTimeout(socoteste, 400); });

  /* mouse: lumina de pe ecran urmărește cursorul, iar mingile și terenul se mută puțin față de ramă, ca la un obiect cu adâncime */
  var rl = 0, px = 0, py = 0, luz = A.querySelector('.ac-luz'), aer = A.querySelector('.ac-aer');
  function adancime(x, y) { raft.style.transform = 'translate3d(' + (x * 4).toFixed(1) + 'px,' + (y * 2).toFixed(1) + 'px,0)'; teren.style.transform = 'translate3d(' + (x * 3).toFixed(1) + 'px,0,0)'; }
  C.addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse') return; px = e.clientX; py = e.clientY; if (!rl) rl = requestAnimationFrame(function () {
    rl = 0; if (!fx()) return; var r = C.getBoundingClientRect(), x = px - r.left, y = py - r.top;
    luz.style.transform = 'translate3d(' + (x - aer.offsetLeft).toFixed(0) + 'px,' + (y - aer.offsetTop).toFixed(0) + 'px,0)'; adancime(x / r.width * 2 - 1, y / r.height * 2 - 1);
  }); }, { passive: true });
  C.addEventListener('pointerleave', function () { adancime(0, 0); });

  /* eroare: tabla se scutură scurt (culoarea o dă CSS-ul) */
  var er = $('auth-error'), era = false;
  if (er) new MutationObserver(function () { var e = er.classList.contains('show'); if (e && !era && fx()) A.animate([0, -7, 6, -4, 3, 0].map(function (x) { return { transform: 'translate3d(' + x + 'px,0,0)' }; }), { duration: 380 }); era = e; }).observe(er, { attributes: true, attributeFilter: ['class'] });

  /* la apăsarea butonului, mingea mare din scenă pleacă spre poartă */
  C.addEventListener('click', function (e) { var b = e.target.closest('#btn-login,#btn-register'); if (b && !b.disabled && fx()) rgScena.minge(); });
  socoteste();
})();

/* rezultate.js — biletele de fotbal în așteptare se validează singure după rezultatele din results/{zi} (functions: fetchResults).
   Potrivirea se face în browser; la cea mai mică îndoială (echipă, meci sau pronostic neclar) biletul rămâne de confirmat manual. */
(() => {
  const FINAL = ['FT', 'AET', 'PEN'], cache = new Map();
  const simplu = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const zi = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10);

  async function meciuri(day) {
    const c = cache.get(day);
    if (c && Date.now() - c.at < 600000) return c.list;
    let list = [];
    try {
      const d = await fbDb.collection('results').doc(day).get();
      if (d.exists) list = JSON.parse(d.data().data);
    } catch (e) { return c ? c.list : []; }
    cache.set(day, { at: Date.now(), list });
    return list;
  }

  /* echipa: toate cuvintele scrise trebuie să fie în numele oficial (sau invers), iar echipele de tineret, feminine sau secunde nu se amestecă cu prima echipă */
  const VID = new Set(['fc', 'cf', 'afc', 'sc', 'cs', 'csm', 'ac', 'fk', 'club']);
  const cuvinte = s => simplu(s).split(' ').filter(w => w && !VID.has(w));
  const marca = w => w.filter(x => /^(u\d\d|w|ii|iii|b|2)$/.test(x)).join();
  function echipa(scris, oficial) {
    const a = cuvinte(scris), b = cuvinte(oficial);
    if (!a.length || !b.length || marca(a) !== marca(b)) return false;
    const [mic, mare] = a.length <= b.length ? [a, b] : [b, a];
    return mic.join('').length >= 4 && mic.every(w => mare.includes(w));
  }
  function gaseste(nume, list) {
    const p = String(nume || '').split(/\s+(?:-|–|—|vs\.?|v)\s+/i);
    if (p.length !== 2) return null;
    let g = list.filter(m => echipa(p[0], m[3]) && echipa(p[1], m[4]));
    const exact = g.filter(m => simplu(m[3]) === simplu(p[0]) && simplu(m[4]) === simplu(p[1]));
    if (exact.length) g = exact;
    return new Set(g.map(m => m[0])).size === 1 ? g[0] : null;
  }

  /* pronosticul → true / false; null = nu știm sigur. Scorul este cel din 90 de minute. */
  function judeca(pronostic, m) {
    let t = String(pronostic || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/,/g, '.').replace(/\s+/g, ' ').trim(), g = m[8], o = m[9];
    const pauza = /^(pauza|prima repriza|repriza 1|ht) | (pauza|prima repriza|repriza 1|ht)$/;
    if (pauza.test(t)) { t = t.replace(pauza, '').trim(); g = m[6]; o = m[7]; }
    t = t.replace(/^(rezultat final|final|solist) /, '');
    if (g === null || o === null) return null;
    const simple = { '1': g > o, x: g === o, '2': g < o, '1x': g >= o, x2: g <= o, '12': g !== o };
    if (Object.prototype.hasOwnProperty.call(simple, t)) return simple[t];
    if (/^(gg|btts|btts da|ambele marcheaza|ambele marcheaza da)$/.test(t)) return g > 0 && o > 0;
    if (/^(ng|ngg|btts nu|ambele marcheaza nu)$/.test(t)) return !(g > 0 && o > 0);
    let r = t.match(/^(?:total goluri )?(peste|over|o|sub|under|u) ?(\d+\.5)(?: goluri| goals)?$/);
    if (r) return /^(peste|over|o)$/.test(r[1]) ? g + o > +r[2] : g + o < +r[2];
    r = t.match(/^scor(?: corect| exact)? (\d+) ?[-:] ?(\d+)$/);
    if (r) return g === +r[1] && o === +r[2];
    return null;
  }

  let lucreaza = false;
  async function valideaza() {
    if (lucreaza || document.hidden || typeof fbDb === 'undefined' || !fbDb || !fbAuth || !fbAuth.currentUser || typeof bets === 'undefined') return;
    lucreaza = true;
    try {
      const azi = new Date().toISOString().slice(0, 10), limita = zi(azi, -14);
      /* auto = l-am închis deja o dată: dacă utilizatorul l-a repus în așteptare, nu-l mai atingem */
      const deschise = bets.filter(b => b.status === 'pending' && !b.auto && (!b.sport || b.sport === 'football') && /^\d{4}-\d\d-\d\d$/.test(b.date) && b.date >= limita && b.date <= zi(azi, 1) && b.events && b.events.length);
      for (const bilet of deschise) {
        const list = [];
        for (const n of [-1, 0, 1, 2]) { const d = zi(bilet.date, n); if (d <= zi(azi, 1)) list.push(...await meciuri(d)); }
        const rez = bilet.events.map(e => {
          const m = gaseste(e.name, list);
          if (!m || !FINAL.includes(m[5])) return null;
          const ok = judeca(e.market, m);
          return ok === null ? null : { ok, scor: `${m[3]} ${m[8]}-${m[9]} ${m[4]}` };
        });
        const stare = rez.some(r => r && !r.ok) ? 'loss' : rez.every(r => r && r.ok) ? 'win' : null;
        const b = bets.find(x => x.id === bilet.id);                    // lista se putea schimba cât am așteptat
        if (!stare || !b || b.status !== 'pending') continue;
        b.auto = true;
        b.events.forEach((e, i) => { if (rez[i]) e.scor = rez[i].scor; });
        changeStatus(b.id, stare);
        const scoruri = [...new Set(rez.filter(Boolean).map(r => r.scor))].join(', ');
        if (typeof showMsgToast === 'function') showMsgToast(`Bilet validat automat: ${stare === 'win' ? 'câștigat' : 'pierdut'} (${scoruri})`, stare === 'win' ? 'success' : 'error');
      }
    } catch (e) { console.warn('[rezultate]', e && e.message); }
    lucreaza = false;
  }

  /* în formular: sugestii de meciuri cu numele oficiale, ca potrivirea să fie sigură */
  function sugestii() {
    const nume = document.getElementById('event-name'), data = document.getElementById('ticket-date');
    if (!nume) return;
    const lista = document.createElement('datalist'), gasite = new Map();
    lista.id = 'rg-meciuri';
    document.body.appendChild(lista);
    nume.setAttribute('list', lista.id);
    nume.addEventListener('input', async () => {
      const ales = gasite.get(nume.value);
      if (ales) {
        const liga = document.getElementById('event-league'), ora = document.getElementById('event-time'), t = new Date(ales[1]);
        if (liga) liga.value = ales[2];
        if (ora && !isNaN(t)) ora.value = t.toTimeString().slice(0, 5);
        return;
      }
      const q = simplu(nume.value);
      if (q.length < 3 || typeof fbDb === 'undefined' || !fbDb) return;
      const list = await meciuri((data && data.value) || new Date().toISOString().slice(0, 10));
      if (simplu(nume.value) !== q) return;
      lista.textContent = ''; gasite.clear();
      list.filter(m => simplu(`${m[3]} ${m[4]}`).includes(q)).slice(0, 12).forEach(m => {
        const v = `${m[3]} - ${m[4]}`, o = document.createElement('option');
        o.value = v; o.label = m[2]; lista.appendChild(o); gasite.set(v, m);
      });
    });
  }

  addEventListener('load', () => { sugestii(); setTimeout(valideaza, 6000); setInterval(valideaza, 600000); });
  document.addEventListener('visibilitychange', () => setTimeout(valideaza, 1500));
})();
