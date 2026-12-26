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
