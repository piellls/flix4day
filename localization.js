(() => {
  'use strict';

  const storageKey = 'olloflix-language';
  const localeTags = {en:'en-US',fr:'fr-FR',ar:'ar-SA',es:'es-ES',nl:'nl-NL',ja:'ja-JP',de:'de-DE',it:'it-IT',pt:'pt-BR',tr:'tr-TR',zh:'zh-CN'};
  const localeNames = {en:'English',fr:'Français',ar:'العربية',es:'Español',nl:'Nederlands',ja:'日本語',de:'Deutsch',it:'Italiano',pt:'Português',tr:'Türkçe',zh:'简体中文'};
  const columns = ['fr','ar','es','nl','ja','de','it','pt','tr','zh'];
  const rows = {
    "Trending Movies":["Films tendance","أفلام رائجة","Películas en tendencia","Populaire films","話題の映画","Filmtrends","Film di tendenza","Filmes em alta","Trend Filmler","热门电影"],
    "Trending TV Shows":["Séries tendance","مسلسلات رائجة","Series en tendencia","Populaire series","話題のシリーズ","Serientrends","Serie di tendenza","Séries em alta","Trend Diziler","热门剧集"],
    "New Releases":["Nouveautés","إصدارات جديدة","Nuevos estrenos","Nieuwe releases","新作","Neuerscheinungen","Nuove uscite","Novos lançamentos","Yeni Çıkanlar","最新上线"],
    "See all":["Tout voir","عرض الكل","Ver todo","Alles bekijken","すべて見る","Alle ansehen","Vedi tutto","Ver tudo","Tümünü gör","查看全部"],
    "Share":["Partager","مشاركة","Compartir","Delen","共有","Teilen","Condividi","Compartilhar","Paylaş","分享"],
    "Share this title":["Partager ce titre","شارك هذا العنوان","Compartir este título","Deze titel delen","この作品を共有","Diesen Titel teilen","Condividi questo titolo","Compartilhar este título","Bu yapımı paylaş","分享这部作品"],
    "Choose where to share":["Choisissez où partager","اختر منصة للمشاركة","Elige dónde compartir","Kies waar je wilt delen","共有先を選択","Wähle, wo du teilen möchtest","Scegli dove condividere","Escolha onde compartilhar","Nerede paylaşacağını seç","选择分享平台"],
    "Title link":["Lien du titre","رابط العنوان","Enlace del título","Link naar de titel","作品のリンク","Link zum Titel","Link del titolo","Link do título","Yapım bağlantısı","作品链接"],
    "Copy link":["Copier le lien","نسخ الرابط","Copiar enlace","Link kopiëren","リンクをコピー","Link kopieren","Copia link","Copiar link","Bağlantıyı kopyala","复制链接"],
    "Copied":["Copié","تم النسخ","Copiado","Gekopieerd","コピー済み","Kopiert","Copiato","Copiado","Kopyalandı","已复制"],
    "Link copied.":["Lien copié.","تم نسخ الرابط.","Enlace copiado.","Link gekopieerd.","リンクをコピーしました。","Link kopiert.","Link copiato.","Link copiado.","Bağlantı kopyalandı.","链接已复制。"],
    "Select and copy the link above.":["Sélectionnez et copiez le lien ci-dessus.","حدّد الرابط أعلاه وانسخه.","Selecciona y copia el enlace de arriba.","Selecteer en kopieer de link hierboven.","上のリンクを選択してコピーしてください。","Wähle den Link oben aus und kopiere ihn.","Seleziona e copia il link qui sopra.","Selecione e copie o link acima.","Yukarıdaki bağlantıyı seçip kopyala.","请选择并复制上方链接。"],
    "Email":["E-mail","البريد الإلكتروني","Correo","E-mail","メール","E-Mail","E-mail","E-mail","E-posta","电子邮件"],
    "More apps":["Autres applications","تطبيقات أخرى","Más aplicaciones","Meer apps","その他のアプリ","Weitere Apps","Altre app","Mais aplicativos","Diğer uygulamalar","更多应用"],
    "Choose a platform or copy the link.":["Choisissez une plateforme ou copiez le lien.","اختر منصة أو انسخ الرابط.","Elige una plataforma o copia el enlace.","Kies een platform of kopieer de link.","共有先を選択するかリンクをコピーしてください。","Wähle eine Plattform oder kopiere den Link.","Scegli una piattaforma o copia il link.","Escolha uma plataforma ou copie o link.","Bir platform seç veya bağlantıyı kopyala.","请选择平台或复制链接。"],
    "Showing results for":["Résultats pour","عرض نتائج البحث عن","Mostrando resultados para","Resultaten voor","検索結果：","Ergebnisse für","Risultati per","Mostrando resultados para","Şunun için sonuçlar:","搜索结果："],
    "Search instead for":["Rechercher plutôt","ابحث بدلًا من ذلك عن","Buscar en su lugar","Toch zoeken naar","元のキーワードで検索：","Stattdessen suchen nach","Cerca invece","Pesquisar em vez disso","Bunun yerine şunu ara:","仍然搜索："],
    "Search — Flix4day":["Recherche — Flix4day","البحث — بوتوفليكس","Buscar — Flix4day","Zoeken — Flix4day","検索 — Flix4day","Suche — Flix4day","Cerca — Flix4day","Pesquisar — Flix4day","Ara — Flix4day","搜索 — Flix4day"],
    "About Us":["À propos","من نحن","Sobre nosotros","Over ons","私たちについて","Über uns","Chi siamo","Sobre nós","Hakkımızda","关于我们"],
    "Clear search":["Effacer la recherche","مسح البحث","Borrar búsqueda","Zoekopdracht wissen","検索をクリア","Suche löschen","Cancella ricerca","Limpar pesquisa","Aramayı temizle","清除搜索"],
    "Movies & series · all years":["Films et séries · toutes les années","أفلام ومسلسلات · كل السنوات","Películas y series · todos los años","Films en series · alle jaren","映画・シリーズ · すべての年","Filme & Serien · alle Jahre","Film e serie · tutti gli anni","Filmes e séries · todos os anos","Filmler ve diziler · tüm yıllar","电影与剧集 · 所有年份"],
    "Searching movies & series…":["Recherche de films et séries…","جارٍ البحث عن الأفلام والمسلسلات…","Buscando películas y series…","Films en series zoeken…","映画・シリーズを検索中…","Filme & Serien werden gesucht…","Ricerca di film e serie…","Pesquisando filmes e séries…","Filmler ve diziler aranıyor…","正在搜索电影与剧集…"],
    "Search is temporarily unavailable.":["La recherche est temporairement indisponible.","البحث غير متاح مؤقتًا.","La búsqueda no está disponible temporalmente.","Zoeken is tijdelijk niet beschikbaar.","検索は一時的に利用できません。","Die Suche ist vorübergehend nicht verfügbar.","La ricerca non è temporaneamente disponibile.","A pesquisa está temporariamente indisponível.","Arama geçici olarak kullanılamıyor.","搜索暂时不可用。"],
    "No titles found":["Aucun titre trouvé","لم يتم العثور على عناوين","No se encontraron títulos","Geen titels gevonden","作品が見つかりません","Keine Titel gefunden","Nessun titolo trovato","Nenhum título encontrado","Yapım bulunamadı","未找到影片"],
    "Try another search or clear your filters to see more picks.":["Essayez une autre recherche ou effacez vos filtres pour voir plus de titres.","جرّب بحثًا آخر أو امسح الفلاتر لعرض المزيد من العناوين.","Prueba otra búsqueda o borra los filtros para ver más títulos.","Probeer een andere zoekopdracht of wis je filters voor meer titels.","別のキーワードで検索するか、フィルターを解除してください。","Versuche eine andere Suche oder lösche die Filter, um mehr Titel zu sehen.","Prova un'altra ricerca o cancella i filtri per vedere altri titoli.","Tente outra pesquisa ou limpe os filtros para ver mais títulos.","Daha fazla yapım için başka bir arama deneyin veya filtreleri temizleyin.","尝试其他关键词或清除筛选条件，查看更多影片。"],
    "Add to My List":["Ajouter à ma liste","أضف إلى قائمتي","Añadir a mi lista","Aan mijn lijst toevoegen","マイリストに追加","Zu meiner Liste hinzufügen","Aggiungi alla mia lista","Adicionar à minha lista","Listeme ekle","加入我的片单"],
    "Remove from My List":["Retirer de ma liste","إزالة من قائمتي","Quitar de mi lista","Uit mijn lijst verwijderen","マイリストから削除","Aus meiner Liste entfernen","Rimuovi dalla mia lista","Remover da minha lista","Listemden kaldır","从我的片单移除"],
    "Flix4day — Movies & Series":["Flix4day — Films et séries", "بوتوفليكس — أفلام ومسلسلات", "Flix4day — Películas y series", "Flix4day — Films en series", "Flix4day — 映画・シリーズ", "Flix4day — Filme & Serien", "Flix4day — Film e serie", "Flix4day — Filmes e séries", "Flix4day — Filmler ve diziler", "Flix4day — 电影与剧集"],
    "Streaming Platform — Flix4day":["Plateforme de streaming — Flix4day", "منصة البث — بوتوفليكس", "Plataforma de streaming — Flix4day", "Streamingplatform — Flix4day", "配信サービス — Flix4day", "Streamingplattform — Flix4day", "Piattaforma streaming — Flix4day", "Plataforma de streaming — Flix4day", "Yayın platformu — Flix4day", "流媒体平台 — Flix4day"],
    "Streaming Services — Flix4day":["Services de streaming — Flix4day", "خدمات البث — بوتوفليكس", "Servicios de streaming — Flix4day", "Streamingdiensten — Flix4day", "配信サービス — Flix4day", "Streamingdienste — Flix4day", "Servizi streaming — Flix4day", "Serviços de streaming — Flix4day", "Yayın hizmetleri — Flix4day", "流媒体服务 — Flix4day"],
    "Browse Movies & TV Shows — Flix4day":["Parcourir les films et séries TV — Flix4day", "تصفح الأفلام والمسلسلات — بوتوفليكس", "Explorar películas y series — Flix4day", "Films en tv-series bekijken — Flix4day", "映画・テレビ番組を探す — Flix4day", "Filme & Serien entdecken — Flix4day", "Esplora film e serie TV — Flix4day", "Explore filmes e séries — Flix4day", "Film ve dizilere göz at — Flix4day", "浏览电影与剧集 — Flix4day"],
    "Movies & Series — Flix4day":["Films et séries — Flix4day", "أفلام ومسلسلات — بوتوفليكس", "Películas y series — Flix4day", "Films en series — Flix4day", "映画・シリーズ — Flix4day", "Filme & Serien — Flix4day", "Film e serie — Flix4day", "Filmes e séries — Flix4day", "Filmler ve diziler — Flix4day", "电影与剧集 — Flix4day"],
    "Player — Flix4day":["Lecteur — Flix4day", "مشغل الفيديو — بوتوفليكس", "Reproductor — Flix4day", "Speler — Flix4day", "プレーヤー — Flix4day", "Player — Flix4day", "Lettore — Flix4day", "Reprodutor — Flix4day", "Oynatıcı — Flix4day", "播放器 — Flix4day"],
    "Get the Flix4day App — Your next watch, with you":["Téléchargez Flix4day — Votre prochain programme partout avec vous", "تطبيق بوتوفليكس — مشاهدتك التالية معك", "Descarga Flix4day — Tu próxima película, contigo", "Download Flix4day — Je volgende kijktip altijd bij je", "Flix4dayアプリ — 次に観る作品をいつもそばに", "Hol dir Flix4day — Dein nächster Film, immer dabei", "Scarica Flix4day — La tua prossima visione, con te", "Baixe Flix4day — Sua próxima sessão, com você", "Flix4day'i indir — Sıradaki favorin hep yanında", "下载 Flix4day — 好片随身看"],
    "THE PLAYER":["LE LECTEUR", "مشغل الفيديو", "EL REPRODUCTOR", "DE SPELER", "プレーヤー", "DER PLAYER", "IL LETTORE", "O REPRODUTOR", "OYNATICI", "播放器"],
    "YOUR CINEMA, YOUR WAY":["VOTRE CINÉMA, À VOTRE FAÇON", "سينماك، كما تحب", "TU CINE, A TU MANERA", "JOUW BIOSCOOP, OP JOUW MANIER", "あなたのシネマを、あなたらしく", "DEIN KINO, DEINE REGELN", "IL TUO CINEMA, A MODO TUO", "SEU CINEMA, DO SEU JEITO", "SENİN SİNEMAN, SENİN TARZIN", "你的影院，你做主"],
    "FLIX4DAY PLAYER":["LECTEUR FLIX4DAY", "مشغل بوتوفليكس", "REPRODUCTOR FLIX4DAY", "FLIX4DAY-SPELER", "FLIX4DAYプレーヤー", "FLIX4DAY-PLAYER", "LETTORE FLIX4DAY", "REPRODUTOR FLIX4DAY", "FLIX4DAY OYNATICI", "FLIX4DAY 播放器"],
    "Make yourself at home.":["Installez-vous confortablement.", "اجلس واسترخِ.", "Ponte cómodo.", "Maak het jezelf gemakkelijk.", "ゆっくりお楽しみください。", "Mach es dir gemütlich.", "Mettiti comodo.", "Sinta-se em casa.", "Kendini evinde hisset.", "放松，就像在家一样。"],
    "A LITTLE CLOSER TO THE STORY":["AU CŒUR DE L’HISTOIRE", "اقترب أكثر من القصة", "MÁS CERCA DE LA HISTORIA", "DICHTER BIJ HET VERHAAL", "物語をもっと身近に", "DER GESCHICHTE EIN STÜCK NÄHER", "UN PO’ PIÙ VICINO ALLA STORIA", "UM POUCO MAIS PERTO DA HISTÓRIA", "HİKÂYEYE BİR ADIM DAHA YAKIN", "更贴近故事"],
    "Ready when you are.":["Prêt quand vous l’êtes.", "نحن جاهزون متى شئت.", "Listo cuando tú quieras.", "Klaar wanneer jij dat bent.", "準備ができたらどうぞ。", "Bereit, wenn du es bist.", "Pronto quando vuoi.", "Pronto quando você estiver.", "Sen hazır olduğunda hazır.", "准备好，随时开始。"],
    "Open a video or playlist.":["Ouvrez une vidéo ou une playlist.", "افتح فيديو أو قائمة تشغيل.", "Abre un vídeo o una lista.", "Open een video of afspeellijst.", "動画またはプレイリストを開いてください。", "Öffne ein Video oder eine Playlist.", "Apri un video o una playlist.", "Abra um vídeo ou uma playlist.", "Bir video veya oynatma listesi aç.", "打开视频或播放列表。"],
    "Your next scene starts here.":["Votre prochaine scène commence ici.", "مشهدك التالي يبدأ هنا.", "Tu próxima escena empieza aquí.", "Je volgende scène begint hier.", "次のシーンはここから。", "Deine nächste Szene beginnt hier.", "La tua prossima scena inizia qui.", "Sua próxima cena começa aqui.", "Sıradaki sahnen burada başlıyor.", "下一幕，从这里开始。"],
    "Open video":["Ouvrir une vidéo", "فتح فيديو", "Abrir vídeo", "Video openen", "動画を開く", "Video öffnen", "Apri video", "Abrir vídeo", "Video aç", "打开视频"],
    "Play a sample":["Lire un extrait", "تشغيل عينة", "Reproducir una muestra", "Voorbeeld afspelen", "サンプルを再生", "Beispiel abspielen", "Riproduci un esempio", "Reproduzir exemplo", "Örnek oynat", "播放示例"],
    "Loading your scene…":["Chargement de votre scène…", "جارٍ تحميل المشهد…", "Cargando tu escena…", "Je scène laden…", "シーンを読み込み中…", "Deine Szene wird geladen…", "Caricamento della scena…", "Carregando sua cena…", "Sahnen yükleniyor…", "正在加载画面…"],
    "Couldn’t open this video.":["Impossible d’ouvrir cette vidéo.", "تعذر فتح هذا الفيديو.", "No se pudo abrir este vídeo.", "Deze video kon niet worden geopend.", "この動画を開けませんでした。", "Dieses Video konnte nicht geöffnet werden.", "Impossibile aprire questo video.", "Não foi possível abrir este vídeo.", "Bu video açılamadı.", "无法打开此视频。"],
    "Open another video":["Ouvrir une autre vidéo", "فتح فيديو آخر", "Abrir otro vídeo", "Een andere video openen", "別の動画を開く", "Anderes Video öffnen", "Apri un altro video", "Abrir outro vídeo", "Başka video aç", "打开其他视频"],
    "Your playlist starts here.":["Votre playlist commence ici.", "قائمة التشغيل تبدأ هنا.", "Tu lista empieza aquí.", "Je afspeellijst begint hier.", "プレイリストはここから。", "Deine Playlist beginnt hier.", "La tua playlist inizia qui.", "Sua playlist começa aqui.", "Oynatma listen burada başlıyor.", "播放列表，从这里开始。"],
    "Open a playlist":["Ouvrir une playlist", "فتح قائمة تشغيل", "Abrir una lista", "Afspeellijst openen", "プレイリストを開く", "Playlist öffnen", "Apri una playlist", "Abrir playlist", "Oynatma listesi aç", "打开播放列表"],
    "Playback settings":["Paramètres de lecture", "إعدادات التشغيل", "Ajustes de reproducción", "Afspeelinstellingen", "再生設定", "Wiedergabeeinstellungen", "Impostazioni di riproduzione", "Configurações de reprodução", "Oynatma ayarları", "播放设置"],
    "Playback speed":["Vitesse de lecture", "سرعة التشغيل", "Velocidad de reproducción", "Afspeelsnelheid", "再生速度", "Wiedergabegeschwindigkeit", "Velocità di riproduzione", "Velocidade de reprodução", "Oynatma hızı", "播放速度"],
    "Normal":["Normale", "عادي", "Normal", "Normaal", "標準", "Normal", "Normale", "Normal", "Normal", "正常"],
    "Audio":["Audio", "الصوت", "Audio", "Audio", "音声", "Audio", "Audio", "Áudio", "Ses", "音频"],
    "Captions":["Sous-titres", "الترجمة النصية", "Subtítulos", "Ondertiteling", "字幕", "Untertitel", "Sottotitoli", "Legendas", "Altyazılar", "字幕"],
    "Open subtitle file":["Ouvrir un fichier de sous-titres", "فتح ملف ترجمة", "Abrir archivo de subtítulos", "Ondertitelbestand openen", "字幕ファイルを開く", "Untertiteldatei öffnen", "Apri file dei sottotitoli", "Abrir arquivo de legendas", "Altyazı dosyası aç", "打开字幕文件"],
    "Volume":["Volume", "مستوى الصوت", "Volumen", "Volume", "音量", "Lautstärke", "Volume", "Volume", "Ses düzeyi", "音量"],
    "No video loaded":["Aucune vidéo chargée", "لم يتم تحميل فيديو", "No hay ningún vídeo cargado", "Geen video geladen", "動画が読み込まれていません", "Kein Video geladen", "Nessun video caricato", "Nenhum vídeo carregado", "Video yüklenmedi", "未加载视频"],
    "Autoplay next":["Lire automatiquement le suivant", "تشغيل التالي تلقائيًا", "Reproducir siguiente automáticamente", "Volgende automatisch afspelen", "次を自動再生", "Nächsten Titel automatisch abspielen", "Riproduci automaticamente il successivo", "Reproduzir próximo automaticamente", "Sonrakini otomatik oynat", "自动播放下一个"],
    "Choose something to watch":["Choisissez quelque chose à regarder", "اختر شيئًا لمشاهدته", "Elige algo para ver", "Kies iets om te kijken", "観たい作品を選択", "Wähle etwas zum Anschauen", "Scegli qualcosa da guardare", "Escolha o que assistir", "İzleyecek bir şey seç", "选择想看的内容"],
    "Drop your next scene.":["Déposez votre prochaine scène.", "أفلت المشهد التالي هنا.", "Suelta tu próxima escena aquí.", "Sleep je volgende scène hierheen.", "次のシーンをドロップしてください。", "Zieh deine nächste Szene hierher.", "Trascina qui la tua prossima scena.", "Arraste sua próxima cena aqui.", "Sıradaki sahneni buraya bırak.", "将视频拖到这里。"],
    "Videos, playlists, and subtitles":["Vidéos, playlists et sous-titres", "فيديوهات وقوائم تشغيل وترجمات", "Vídeos, listas y subtítulos", "Video’s, afspeellijsten en ondertitels", "動画、プレイリスト、字幕", "Videos, Playlists und Untertitel", "Video, playlist e sottotitoli", "Vídeos, playlists e legendas", "Videolar, oynatma listeleri ve altyazılar", "视频、播放列表和字幕"],
    "THE FLIX4DAY EXPERIENCE":["L’EXPÉRIENCE FLIX4DAY", "تجربة بوتوفليكس", "LA EXPERIENCIA FLIX4DAY", "DE FLIX4DAY-ERVARING", "FLIX4DAYの体験", "DAS FLIX4DAY-ERLEBNIS", "L’ESPERIENZA FLIX4DAY", "A EXPERIÊNCIA FLIX4DAY", "FLIX4DAY DENEYİMİ", "FLIX4DAY 体验"],
    "A front-row seat to your favorites.":["Au premier rang pour vos favoris.", "مقعدك في الصف الأول لمفضلاتك.", "En primera fila para tus favoritos.", "Eerste rang voor je favorieten.", "お気に入りを特等席で。", "Deine Favoriten aus der ersten Reihe.", "Un posto in prima fila per i tuoi preferiti.", "Um lugar na primeira fila para seus favoritos.", "Favorilerin için ön sırada bir yer.", "坐在前排，畅享最爱。"],
    "MP4 videos. M3U playlists. HLS streaming.":["Vidéos MP4. Playlists M3U. Streaming HLS.", "فيديوهات MP4. قوائم M3U. بث HLS.", "Vídeos MP4. Listas M3U. Streaming HLS.", "MP4-video’s. M3U-afspeellijsten. HLS-streaming.", "MP4動画、M3Uプレイリスト、HLSストリーミング。", "MP4-Videos. M3U-Playlists. HLS-Streaming.", "Video MP4. Playlist M3U. Streaming HLS.", "Vídeos MP4. Playlists M3U. Streaming HLS.", "MP4 videolar. M3U listeler. HLS yayını.", "MP4 视频。M3U 播放列表。HLS 流媒体。"],
    "Keyboard shortcuts":["Raccourcis clavier", "اختصارات لوحة المفاتيح", "Atajos de teclado", "Sneltoetsen", "キーボードショートカット", "Tastenkombinationen", "Scorciatoie da tastiera", "Atalhos do teclado", "Klavye kısayolları", "键盘快捷键"],
    "Settle in. Press play.":["Installez-vous. Appuyez sur lecture.", "استرخِ واضغط تشغيل.", "Ponte cómodo. Pulsa reproducir.", "Ga lekker zitten. Druk op afspelen.", "ゆっくりして、再生を押してください。", "Mach es dir gemütlich. Drück auf Play.", "Mettiti comodo. Premi play.", "Acomode-se. Aperte o play.", "Rahatına bak. Oynat'a bas.", "坐好，开始播放。"],
    "Back to discovery":["Retour à la découverte", "العودة إلى الاستكشاف", "Volver a descubrir", "Terug naar ontdekken", "作品を探すに戻る", "Zurück zum Entdecken", "Torna a Esplora", "Voltar a explorar", "Keşfetmeye dön", "返回探索"],
    "Open something great.":["Ouvrez un bon film.", "افتح شيئًا رائعًا.", "Abre algo genial.", "Open iets moois.", "素敵な作品を開こう。", "Öffne etwas Großartiges.", "Apri qualcosa di speciale.", "Abra algo incrível.", "Harika bir şey aç.", "打开精彩内容。"],
    "A video link, a playlist, or a file from your device.":["Un lien vidéo, une playlist ou un fichier de votre appareil.", "رابط فيديو أو قائمة تشغيل أو ملف من جهازك.", "Un enlace, una lista o un archivo de tu dispositivo.", "Een videolink, afspeellijst of bestand van je apparaat.", "動画リンク、プレイリスト、または端末内のファイル。", "Ein Videolink, eine Playlist oder eine Datei von deinem Gerät.", "Un link video, una playlist o un file dal tuo dispositivo.", "Um link de vídeo, uma playlist ou um arquivo do seu dispositivo.", "Bir video bağlantısı, oynatma listesi veya cihazındaki bir dosya.", "视频链接、播放列表或设备上的文件。"],
    "Video or playlist URL":["URL vidéo ou playlist", "رابط فيديو أو قائمة تشغيل", "URL de vídeo o lista", "Video- of afspeellijst-URL", "動画またはプレイリストのURL", "Video- oder Playlist-URL", "URL del video o della playlist", "URL do vídeo ou da playlist", "Video veya oynatma listesi URL'si", "视频或播放列表链接"],
    "Auto detect":["Détection automatique", "اكتشاف تلقائي", "Detección automática", "Automatisch detecteren", "自動検出", "Automatisch erkennen", "Rileva automaticamente", "Detectar automaticamente", "Otomatik algıla", "自动检测"],
    "MP4 video":["Vidéo MP4", "فيديو MP4", "Vídeo MP4", "MP4-video", "MP4動画", "MP4-Video", "Video MP4", "Vídeo MP4", "MP4 video", "MP4 视频"],
    "Open URL":["Ouvrir l’URL", "فتح الرابط", "Abrir URL", "URL openen", "URLを開く", "URL öffnen", "Apri URL", "Abrir URL", "URL aç", "打开链接"],
    "or open from your device":["ou ouvrir depuis votre appareil", "أو افتح من جهازك", "o abrir desde tu dispositivo", "of open vanaf je apparaat", "または端末から開く", "oder von deinem Gerät öffnen", "oppure apri dal tuo dispositivo", "ou abra do seu dispositivo", "veya cihazından aç", "或从设备打开"],
    "Choose files":["Choisir des fichiers", "اختر ملفات", "Elegir archivos", "Bestanden kiezen", "ファイルを選択", "Dateien auswählen", "Scegli file", "Escolher arquivos", "Dosya seç", "选择文件"],
    "Choose folder":["Choisir un dossier", "اختر مجلدًا", "Elegir carpeta", "Map kiezen", "フォルダを選択", "Ordner auswählen", "Scegli cartella", "Escolher pasta", "Klasör seç", "选择文件夹"],
    "Local files stay on your device. For a local playlist, include its video or segment files.":["Les fichiers locaux restent sur votre appareil. Pour une playlist locale, incluez les vidéos ou segments.", "تبقى الملفات المحلية على جهازك. أرفق ملفات الفيديو أو المقاطع مع قائمة التشغيل المحلية.", "Los archivos locales permanecen en tu dispositivo. Incluye los vídeos o segmentos de la lista local.", "Lokale bestanden blijven op je apparaat. Voeg voor een lokale lijst de video- of segmentbestanden toe.", "ローカルファイルは端末内に保存されます。ローカルプレイリストには動画またはセグメントファイルも含めてください。", "Lokale Dateien bleiben auf deinem Gerät. Füge bei einer lokalen Playlist die Videos oder Segmentdateien hinzu.", "I file locali restano sul dispositivo. Per una playlist locale, includi i video o i file dei segmenti.", "Os arquivos locais ficam no seu dispositivo. Em uma playlist local, inclua os vídeos ou arquivos de segmentos.", "Yerel dosyalar cihazında kalır. Yerel oynatma listesine video veya segment dosyalarını da ekle.", "本地文件会保留在你的设备上。本地播放列表需包含视频或分段文件。"],
    "Home":["Accueil", "الرئيسية", "Inicio", "Home", "ホーム", "Startseite", "Home", "Início", "Ana sayfa", "首页"],
    "Movies":["Films", "أفلام", "Películas", "Films", "映画", "Filme", "Film", "Filmes", "Filmler", "电影"],
    "TV Shows":["Séries TV", "مسلسلات تلفزيونية", "Series", "Tv-series", "テレビ番組", "Serien", "Serie TV", "Séries", "Diziler", "剧集"],
    "TV":["TV", "تلفزيون", "TV", "TV", "テレビ", "TV", "TV", "TV", "TV", "电视"],
    "Discover":["Découvrir", "اكتشف", "Descubrir", "Ontdekken", "見つける", "Entdecken", "Esplora", "Explorar", "Keşfet", "探索"],
    "Providers":["Plateformes", "المنصات", "Plataformas", "Diensten", "配信サービス", "Anbieter", "Piattaforme", "Plataformas", "Platformlar", "平台"],
    "My List":["Ma liste", "قائمتي", "Mi lista", "Mijn lijst", "マイリスト", "Meine Liste", "La mia lista", "Minha lista", "Listem", "我的片单"],
    "Site language":["Langue du site", "لغة الموقع", "Idioma del sitio", "Sitetaal", "サイトの言語", "Sprache der Website", "Lingua del sito", "Idioma do site", "Site dili", "网站语言"],
    "Change site language":["Changer la langue du site", "تغيير لغة الموقع", "Cambiar el idioma del sitio", "Taal van de site wijzigen", "サイトの言語を変更", "Sprache der Website ändern", "Cambia la lingua del sito", "Alterar idioma do site", "Site dilini değiştir", "更改网站语言"],
    "Translate":["Traduire","ترجمة","Traducir","Vertalen","翻訳","Übersetzen","Traduci","Traduzir","Çevir","翻译"],
    "Choose site language":["Choisir la langue du site", "اختر لغة الموقع", "Elige el idioma del sitio", "Kies de sitetaal", "サイトの言語を選択", "Sprache der Website wählen", "Scegli la lingua del sito", "Escolha o idioma do site", "Site dilini seç", "选择网站语言"],
    "Search":["Rechercher", "بحث", "Buscar", "Zoeken", "検索", "Suchen", "Cerca", "Buscar", "Ara", "搜索"],
    "Search titles":["Rechercher des titres", "البحث عن العناوين", "Buscar títulos", "Titels zoeken", "作品を検索", "Titel suchen", "Cerca titoli", "Buscar títulos", "Yapım ara", "搜索影片"],
    "Search all movies and series":["Rechercher tous les films et séries", "ابحث في كل الأفلام والمسلسلات", "Buscar todas las películas y series", "Zoek alle films en series", "すべての映画とシリーズを検索", "Alle Filme und Serien durchsuchen", "Cerca tutti i film e le serie", "Buscar todos os filmes e séries", "Tüm film ve dizilerde ara", "搜索所有电影与剧集"],
    "Search movies, series…":["Rechercher des films, séries…", "ابحث عن أفلام ومسلسلات…", "Buscar películas y series…", "Zoek films en series…", "映画やシリーズを検索…", "Filme, Serien suchen…", "Cerca film, serie…", "Buscar filmes, séries…", "Film, dizi ara…", "搜索电影、剧集…"],
    "Find your next watch":["Trouvez votre prochain programme", "اعثر على ما ستشاهده لاحقًا", "Encuentra qué ver después", "Vind je volgende kijktip", "次に観る作品を見つけよう", "Finde deinen nächsten Film", "Trova cosa guardare", "Encontre o que assistir", "Sırada ne izleyeceğini bul", "发现下一部好片"],
    "Close search":["Fermer la recherche", "إغلاق البحث", "Cerrar búsqueda", "Zoeken sluiten", "検索を閉じる", "Suche schließen", "Chiudi ricerca", "Fechar busca", "Aramayı kapat", "关闭搜索"],
    "Start typing to search movies and series from every year.":["Commencez à écrire pour rechercher des films et séries de toutes les années.", "ابدأ الكتابة للبحث عن أفلام ومسلسلات من كل السنوات.", "Empieza a escribir para buscar películas y series de cualquier año.", "Typ om films en series uit elk jaar te zoeken.", "入力して、あらゆる年代の映画やシリーズを検索できます。", "Tippe, um Filme und Serien aus allen Jahren zu suchen.", "Inizia a scrivere per cercare film e serie di ogni anno.", "Comece a digitar para buscar filmes e séries de todos os anos.", "Her yıldan film ve dizi aramak için yazmaya başla.", "输入关键词，搜索各个年份的电影与剧集。"],
    "See all results":["Voir tous les résultats", "عرض كل النتائج", "Ver todos los resultados", "Alle resultaten bekijken", "すべての結果を見る", "Alle Ergebnisse ansehen", "Vedi tutti i risultati", "Ver todos os resultados", "Tüm sonuçları gör", "查看全部结果"],
    "Worldwide":["Dans le monde", "حول العالم", "En todo el mundo", "Wereldwijd", "世界", "Weltweit", "In tutto il mondo", "No mundo todo", "Dünya çapında", "全球"],
    "Trending worldwide":["Tendances dans le monde", "الرائج حول العالم", "Tendencias mundiales", "Wereldwijd trending", "世界のトレンド", "Weltweit im Trend", "Di tendenza nel mondo", "Em alta no mundo", "Dünya çapında popüler", "全球热门"],
    "Play":["Lire", "تشغيل", "Reproducir", "Afspelen", "再生", "Abspielen", "Riproduci", "Reproduzir", "Oynat", "播放"],
    "More Info":["Plus d’infos", "مزيد من المعلومات", "Más información", "Meer informatie", "詳細情報", "Mehr Infos", "Altre informazioni", "Mais informações", "Daha fazla bilgi", "更多信息"],
    "Add to watchlist":["Ajouter à ma liste", "أضف إلى قائمتي", "Añadir a mi lista", "Toevoegen aan mijn lijst", "マイリストに追加", "Zur Merkliste hinzufügen", "Aggiungi alla lista", "Adicionar à lista", "İzleme listesine ekle", "加入片单"],
    "Popular services":["Services populaires", "الخدمات الشائعة", "Servicios populares", "Populaire diensten", "人気のサービス", "Beliebte Dienste", "Servizi popolari", "Serviços populares", "Popüler hizmetler", "热门服务"],
    "Popular movies":["Films populaires", "أفلام شائعة", "Películas populares", "Populaire films", "人気の映画", "Beliebte Filme", "Film popolari", "Filmes populares", "Popüler filmler", "热门电影"],
    "Popular TV shows":["Séries populaires", "مسلسلات شائعة", "Series populares", "Populaire tv-series", "人気のテレビ番組", "Beliebte Serien", "Serie TV popolari", "Séries populares", "Popüler diziler", "热门剧集"],
    "Top rated movies":["Films les mieux notés", "أعلى الأفلام تقييمًا", "Películas mejor valoradas", "Best beoordeelde films", "高評価の映画", "Bestbewertete Filme", "Film più votati", "Filmes mais bem avaliados", "En yüksek puanlı filmler", "高分电影"],
    "Top rated TV shows":["Séries les mieux notées", "أعلى المسلسلات تقييمًا", "Series mejor valoradas", "Best beoordeelde tv-series", "高評価のテレビ番組", "Bestbewertete Serien", "Serie TV più votate", "Séries mais bem avaliadas", "En yüksek puanlı diziler", "高分剧集"],
    "Just added":["Ajouts récents", "أُضيفت حديثًا", "Añadido recientemente", "Nieuw toegevoegd", "新着", "Neu hinzugefügt", "Appena aggiunti", "Adicionados recentemente", "Yeni eklenenler", "最新上架"],
    "New episodes":["Nouveaux épisodes", "حلقات جديدة", "Nuevos episodios", "Nieuwe afleveringen", "新エピソード", "Neue Folgen", "Nuovi episodi", "Novos episódios", "Yeni bölümler", "最新集数"],
    "Browse all":["Tout parcourir", "تصفح الكل", "Ver todo", "Alles bekijken", "すべて見る", "Alle ansehen", "Esplora tutto", "Ver tudo", "Tümüne göz at", "查看全部"],
    "Browse All":["Tout parcourir", "تصفح الكل", "Ver todo", "Alles bekijken", "すべて見る", "Alle ansehen", "Esplora tutto", "Ver tudo", "Tümüne göz at", "查看全部"],
    "All services":["Tous les services", "كل الخدمات", "Todos los servicios", "Alle diensten", "すべてのサービス", "Alle Dienste", "Tutti i servizi", "Todos os serviços", "Tüm hizmetler", "全部服务"],
    "All genres":["Tous les genres", "كل الأنواع", "Todos los géneros", "Alle genres", "すべてのジャンル", "Alle Genres", "Tutti i generi", "Todos os gêneros", "Tüm türler", "全部类型"],
    "Movies & TV Shows":["Films et séries TV", "أفلام ومسلسلات تلفزيونية", "Películas y series", "Films en tv-series", "映画・テレビ番組", "Filme & Serien", "Film e serie TV", "Filmes e séries", "Filmler ve diziler", "电影与剧集"],
    "Movie":["Film", "فيلم", "Película", "Film", "映画", "Film", "Film", "Filme", "Film", "电影"],
    "TV Show":["Série TV", "مسلسل تلفزيوني", "Serie", "Tv-serie", "テレビ番組", "Serie", "Serie TV", "Série", "Dizi", "剧集"],
    "Series":["Séries", "مسلسلات", "Series", "Series", "シリーズ", "Serien", "Serie", "Séries", "Diziler", "剧集"],
    "Showing":["Affichage", "يعرض", "Mostrando", "Weergegeven", "表示中", "Aktuell", "In evidenza", "Em exibição", "Gösterilen", "正在展示"],
    "Trending This Week":["Tendances de la semaine", "الرائج هذا الأسبوع", "Tendencias de esta semana", "Trending deze week", "今週のトレンド", "Diese Woche im Trend", "Di tendenza questa settimana", "Em alta nesta semana", "Bu hafta popüler", "本周热门"],
    "Most Popular":["Les plus populaires", "الأكثر شهرة", "Más populares", "Populairst", "人気順", "Am beliebtesten", "Più popolari", "Mais populares", "En popüler", "最受欢迎"],
    "Newest First":["Les plus récents", "الأحدث أولًا", "Más recientes", "Nieuwste eerst", "新しい順", "Neueste zuerst", "Più recenti", "Mais recentes", "Önce en yeniler", "最新优先"],
    "Top Rated":["Les mieux notés", "الأعلى تقييمًا", "Mejor valorados", "Best beoordeeld", "評価順", "Bestbewertet", "Più votati", "Mais bem avaliados", "En yüksek puanlı", "高分榜"],
    "Upcoming Movies":["Films à venir", "أفلام قادمة", "Próximos estrenos", "Binnenkort in de bioscoop", "公開予定の映画", "Demnächst im Kino", "Film in arrivo", "Próximos lançamentos", "Yakında çıkacak filmler", "即将上映"],
    "Now Playing":["À l’affiche", "يعرض الآن", "En cartelera", "Nu in de bioscoop", "上映中", "Jetzt im Kino", "Ora al cinema", "Em cartaz", "Vizyonda", "正在热映"],
    "Reset":["Réinitialiser", "إعادة ضبط", "Restablecer", "Resetten", "リセット", "Zurücksetzen", "Reimposta", "Redefinir", "Sıfırla", "重置"],
    "Any year":["Toutes les années", "أي سنة", "Cualquier año", "Elk jaar", "すべての年", "Alle Jahre", "Qualsiasi anno", "Qualquer ano", "Tüm yıllar", "不限年份"],
    "Any language":["Toutes les langues", "أي لغة", "Cualquier idioma", "Elke taal", "すべての言語", "Alle Sprachen", "Qualsiasi lingua", "Qualquer idioma", "Tüm diller", "不限语言"],
    "Any rating":["Toutes les notes", "أي تقييم", "Cualquier puntuación", "Elke beoordeling", "すべての評価", "Alle Bewertungen", "Qualsiasi voto", "Qualquer avaliação", "Tüm puanlar", "不限评分"],
    "Any country":["Tous les pays", "أي دولة", "Cualquier país", "Elk land", "すべての国", "Alle Länder", "Qualsiasi paese", "Qualquer país", "Tüm ülkeler", "不限国家"],
    "Release year":["Année de sortie", "سنة الإصدار", "Año de estreno", "Jaar van uitgave", "公開年", "Erscheinungsjahr", "Anno di uscita", "Ano de lançamento", "Çıkış yılı", "上映年份"],
    "Original language":["Langue originale", "اللغة الأصلية", "Idioma original", "Oorspronkelijke taal", "原語", "Originalsprache", "Lingua originale", "Idioma original", "Orijinal dil", "原始语言"],
    "Minimum rating":["Note minimale", "الحد الأدنى للتقييم", "Puntuación mínima", "Minimale beoordeling", "最低評価", "Mindestbewertung", "Voto minimo", "Avaliação mínima", "En düşük puan", "最低评分"],
    "Country of origin":["Pays d’origine", "بلد المنشأ", "País de origen", "Land van herkomst", "製作国", "Herkunftsland", "Paese d’origine", "País de origem", "Yapım ülkesi", "出品国家"],
    "All titles":["Tous les titres", "كل العناوين", "Todos los títulos", "Alle titels", "すべての作品", "Alle Titel", "Tutti i titoli", "Todos os títulos", "Tüm yapımlar", "全部影片"],
    "No titles are available right now. Please check back soon.":["Aucun titre n’est disponible pour le moment. Revenez bientôt.", "لا تتوفر عناوين حاليًا. يرجى التحقق مرة أخرى قريبًا.", "No hay títulos disponibles ahora. Vuelve a consultar pronto.", "Er zijn nu geen titels beschikbaar. Kom binnenkort terug.", "現在利用できる作品はありません。しばらくしてからもう一度お試しください。", "Momentan sind keine Titel verfügbar. Schau bald wieder vorbei.", "Al momento non ci sono titoli disponibili. Riprova presto.", "Nenhum título disponível agora. Volte em breve.", "Şu anda yapım bulunmuyor. Lütfen daha sonra tekrar bak.", "暂时没有可用影片，请稍后再来看看。"],
    "Read More":["Lire la suite", "اقرأ المزيد", "Leer más", "Lees meer", "続きを読む", "Mehr lesen", "Leggi di più", "Ler mais", "Devamını oku", "展开"],
    "Read Less":["Lire moins", "اقرأ أقل", "Leer menos", "Lees minder", "閉じる", "Weniger lesen", "Leggi meno", "Ler menos", "Daha az göster", "收起"],
    "Episodes":["Épisodes", "الحلقات", "Episodios", "Afleveringen", "エピソード", "Folgen", "Episodi", "Episódios", "Bölümler", "集数"],
    "Cast":["Distribution", "طاقم التمثيل", "Reparto", "Cast", "キャスト", "Besetzung", "Cast", "Elenco", "Oyuncular", "演员"],
    "Trailer":["Bande-annonce", "الإعلان التشويقي", "Tráiler", "Trailer", "予告編", "Trailer", "Trailer", "Trailer", "Fragman", "预告片"],
    "Close trailer":["Fermer la bande-annonce", "إغلاق الإعلان التشويقي", "Cerrar tráiler", "Trailer sluiten", "予告編を閉じる", "Trailer schließen", "Chiudi trailer", "Fechar trailer", "Fragmanı kapat", "关闭预告片"],
    "Play trailer":["Lire la bande-annonce", "تشغيل الإعلان التشويقي", "Reproducir tráiler", "Trailer afspelen", "予告編を再生", "Trailer abspielen", "Riproduci trailer", "Reproduzir trailer", "Fragmanı oynat", "播放预告片"],
    "Find official trailer":["Trouver la bande-annonce officielle", "العثور على الإعلان الرسمي", "Buscar tráiler oficial", "Officiële trailer zoeken", "公式予告編を探す", "Offiziellen Trailer finden", "Trova il trailer ufficiale", "Encontrar trailer oficial", "Resmî fragmanı bul", "查找官方预告片"],
    "Search episode…":["Rechercher un épisode…", "ابحث عن حلقة…", "Buscar episodio…", "Aflevering zoeken…", "エピソードを検索…", "Folge suchen…", "Cerca episodio…", "Buscar episódio…", "Bölüm ara…", "搜索集数…"],
    "Choose a season":["Choisir une saison", "اختر موسمًا", "Elige una temporada", "Kies een seizoen", "シーズンを選択", "Staffel auswählen", "Scegli una stagione", "Escolha uma temporada", "Sezon seç", "选择季"],
    "Previous episodes":["Épisodes précédents", "الحلقات السابقة", "Episodios anteriores", "Vorige afleveringen", "前のエピソード", "Vorherige Folgen", "Episodi precedenti", "Episódios anteriores", "Önceki bölümler", "上一组剧集"],
    "Next episodes":["Épisodes suivants", "الحلقات التالية", "Episodios siguientes", "Volgende afleveringen", "次のエピソード", "Nächste Folgen", "Episodi successivi", "Próximos episódios", "Sonraki bölümler", "下一组剧集"],
    "Previous titles":["Titres précédents", "العناوين السابقة", "Títulos anteriores", "Vorige titels", "前の作品", "Vorherige Titel", "Titoli precedenti", "Títulos anteriores", "Önceki yapımlar", "上一组影片"],
    "Next titles":["Titres suivants", "العناوين التالية", "Títulos siguientes", "Volgende titels", "次の作品", "Nächste Titel", "Titoli successivi", "Próximos títulos", "Sonraki yapımlar", "下一组影片"],
    "Open My List":["Ouvrir ma liste", "افتح قائمتي", "Abrir mi lista", "Mijn lijst openen", "マイリストを開く", "Meine Liste öffnen", "Apri la mia lista", "Abrir minha lista", "Listemi aç", "打开我的片单"],
    "Go to top":["Retour en haut", "العودة إلى الأعلى", "Volver arriba", "Naar boven", "トップへ戻る", "Nach oben", "Torna in alto", "Ir para o topo", "Başa dön", "返回顶部"],
    "Search all movies and TV shows.":["Rechercher tous les films et séries TV.", "ابحث في كل الأفلام والمسلسلات التلفزيونية.", "Buscar todas las películas y series.", "Zoek alle films en tv-series.", "すべての映画とテレビ番組を検索。", "Alle Filme und Serien durchsuchen.", "Cerca tutti i film e le serie TV.", "Buscar todos os filmes e séries.", "Tüm film ve dizilerde ara.", "搜索所有电影与剧集。"],
    "Worldwide catalog":["Catalogue mondial", "كتالوج عالمي", "Catálogo mundial", "Wereldwijde catalogus", "世界のカタログ", "Weltweiter Katalog", "Catalogo mondiale", "Catálogo mundial", "Dünya kataloğu", "全球片库"],
    "Settings":["Paramètres", "الإعدادات", "Ajustes", "Instellingen", "設定", "Einstellungen", "Impostazioni", "Configurações", "Ayarlar", "设置"],
    "Close":["Fermer", "إغلاق", "Cerrar", "Sluiten", "閉じる", "Schließen", "Chiudi", "Fechar", "Kapat", "关闭"],
    "Save":["Enregistrer", "حفظ", "Guardar", "Opslaan", "保存", "Speichern", "Salva", "Salvar", "Kaydet", "保存"],
    "Loading…":["Chargement…", "جارٍ التحميل…", "Cargando…", "Laden…", "読み込み中…", "Wird geladen…", "Caricamento…", "Carregando…", "Yükleniyor…", "加载中…"],
    "Try again":["Réessayer", "حاول مرة أخرى", "Intentar de nuevo", "Opnieuw proberen", "再試行", "Erneut versuchen", "Riprova", "Tentar novamente", "Tekrar dene", "重试"],
    "View all":["Tout voir", "عرض الكل", "Ver todo", "Alles bekijken", "すべて表示", "Alle ansehen", "Vedi tutto", "Ver tudo", "Tümünü gör", "查看全部"],
    "Watch now":["Regarder maintenant", "شاهد الآن", "Ver ahora", "Nu kijken", "今すぐ見る", "Jetzt ansehen", "Guarda ora", "Assistir agora", "Şimdi izle", "立即观看"],
    "Your next favorite":["Votre prochain coup de cœur", "مفضلتك القادمة", "Tu próximo favorito", "Je volgende favoriet", "次のお気に入り", "Dein nächster Favorit", "Il tuo prossimo preferito", "Seu próximo favorito", "Sıradaki favorin", "发现你的下一部最爱"],
    "Top 10 today":["Top 10 du jour", "أفضل 10 اليوم", "Top 10 de hoy", "Top 10 vandaag", "今日のトップ10", "Top 10 heute", "Top 10 di oggi", "Top 10 de hoje", "Bugünün ilk 10'u", "今日前十"],
    "Top 10 movies":["Top 10 des films", "أفضل 10 أفلام", "Top 10 películas", "Top 10 films", "映画トップ10", "Top 10 Filme", "Top 10 film", "Top 10 filmes", "En iyi 10 film", "电影前十"],
    "Top 10 shows":["Top 10 des séries", "أفضل 10 مسلسلات", "Top 10 series", "Top 10 series", "シリーズトップ10", "Top 10 Serien", "Top 10 serie", "Top 10 séries", "En iyi 10 dizi", "剧集前十"],
    "Just Added Movies":["Films ajoutés récemment", "أفلام أُضيفت حديثًا", "Películas recién añadidas", "Nieuw toegevoegde films", "新着映画", "Neu hinzugefügte Filme", "Film appena aggiunti", "Filmes adicionados recentemente", "Yeni eklenen filmler", "最新上架电影"],
    "New TV Shows":["Nouvelles séries TV", "مسلسلات تلفزيونية جديدة", "Nuevas series", "Nieuwe tv-series", "新着テレビ番組", "Neue Serien", "Nuove serie TV", "Novas séries", "Yeni diziler", "最新剧集"],
    "Popular Now":["Populaire en ce moment", "الرائج الآن", "Popular ahora", "Nu populair", "今人気", "Jetzt beliebt", "Popolari ora", "Populares agora", "Şu an popüler", "当下热门"],
    "Streaming providers":["Plateformes de streaming", "منصات البث", "Plataformas de streaming", "Streamingdiensten", "動画配信サービス", "Streaminganbieter", "Piattaforme streaming", "Plataformas de streaming", "Yayın platformları", "流媒体平台"],
    "Browse by platform":["Parcourir par plateforme", "تصفح حسب المنصة", "Explorar por plataforma", "Bladeren op platform", "配信サービスから探す", "Nach Plattform entdecken", "Esplora per piattaforma", "Explorar por plataforma", "Platforma göre göz at", "按平台浏览"],
    "Discover movies & series":["Découvrir des films et séries", "اكتشف الأفلام والمسلسلات", "Descubre películas y series", "Ontdek films en series", "映画・シリーズを見つける", "Filme & Serien entdecken", "Scopri film e serie", "Descubra filmes e séries", "Film ve dizileri keşfet", "发现电影与剧集"],
    "Movies & series":["Films et séries", "أفلام ومسلسلات", "Películas y series", "Films en series", "映画・シリーズ", "Filme & Serien", "Film e serie", "Filmes e séries", "Filmler ve diziler", "电影与剧集"],
    "Browse titles available on your favorite platform.":["Parcourez les titres disponibles sur votre plateforme préférée.", "تصفح العناوين المتاحة على منصتك المفضلة.", "Explora los títulos disponibles en tu plataforma favorita.", "Bekijk titels op je favoriete streamingdienst.", "お気に入りの配信サービスで視聴できる作品を探す。", "Entdecke Titel auf deiner Lieblingsplattform.", "Esplora i titoli sulla tua piattaforma preferita.", "Explore os títulos disponíveis na sua plataforma favorita.", "Favori platformundaki yapımlara göz at.", "浏览你喜爱平台上的影片。"],
    "Trending movies & series":["Films et séries tendance", "أفلام ومسلسلات رائجة", "Películas y series populares", "Trending films en series", "人気の映画・シリーズ", "Filme & Serien im Trend", "Film e serie di tendenza", "Filmes e séries em alta", "Popüler film ve diziler", "热门电影与剧集"],
    "Popular near you":["Populaire près de chez vous", "الرائج بالقرب منك", "Popular cerca de ti", "Populair bij jou", "近くで人気", "In deiner Nähe beliebt", "Popolari nella tua zona", "Populares na sua região", "Bölgende popüler", "本地热门"],
    "Where to watch":["Où regarder", "أين تشاهد", "Dónde ver", "Waar te kijken", "視聴方法", "Wo anschauen", "Dove guardare", "Onde assistir", "Nerede izlenir", "观看平台"],
    "OUT NOW":["DISPONIBLE", "متاح الآن", "YA DISPONIBLE", "NU BESCHIKBAAR", "配信中", "JETZT VERFÜGBAR", "ORA DISPONIBILI", "JÁ DISPONÍVEIS", "ŞİMDİ YAYINDA", "现已上线"],
    "TRENDING TODAY":["TENDANCES DU JOUR", "الرائج اليوم", "TENDENCIAS DE HOY", "TRENDING VANDAAG", "今日のトレンド", "HEUTE IM TREND", "DI TENDENZA OGGI", "EM ALTA HOJE", "BUGÜN POPÜLER", "今日热门"],
    "POPULAR NEAR YOU":["POPULAIRE PRÈS DE CHEZ VOUS", "الرائج بالقرب منك", "POPULAR CERCA DE TI", "POPULAIR BIJ JOU", "近くで人気", "IN DEINER NÄHE BELIEBT", "POPOLARI NELLA TUA ZONA", "POPULARES NA SUA REGIÃO", "BÖLGENDE POPÜLER", "本地热门"],
    "WHERE TO WATCH":["OÙ REGARDER", "أين تشاهد", "DÓNDE VER", "WAAR TE KIJKEN", "視聴方法", "WO ANSCHAUEN", "DOVE GUARDARE", "ONDE ASSISTIR", "NEREDE İZLENİR", "观看平台"],
    "Hidden gems":["Pépites cachées", "جواهر مخفية", "Joyas ocultas", "Verborgen parels", "隠れた名作", "Geheimtipps", "Gemme nascoste", "Pérolas escondidas", "Gizli cevherler", "遗珠佳作"],
    "Best of":["Les meilleurs", "الأفضل", "Lo mejor", "Het beste", "おすすめ", "Das Beste von", "Il meglio di", "O melhor de", "En iyiler", "精选佳作"],
    "Action":["Action", "أكشن", "Acción", "Actie", "アクション", "Action", "Azione", "Ação", "Aksiyon", "动作"],
    "Adventure":["Aventure", "مغامرات", "Aventura", "Avontuur", "アドベンチャー", "Abenteuer", "Avventura", "Aventura", "Macera", "冒险"],
    "Animation":["Animation", "رسوم متحركة", "Animación", "Animatie", "アニメーション", "Animation", "Animazione", "Animação", "Animasyon", "动画"],
    "Comedy":["Comédie", "كوميديا", "Comedia", "Komedie", "コメディ", "Komödie", "Commedia", "Comédia", "Komedi", "喜剧"],
    "Crime":["Policier", "جريمة", "Crimen", "Misdaad", "犯罪", "Krimi", "Crimine", "Crime", "Suç", "犯罪"],
    "Documentary":["Documentaire", "وثائقي", "Documental", "Documentaire", "ドキュメンタリー", "Dokumentation", "Documentario", "Documentário", "Belgesel", "纪录片"],
    "Drama":["Drame", "دراما", "Drama", "Drama", "ドラマ", "Drama", "Dramma", "Drama", "Dram", "剧情"],
    "Family":["Famille", "عائلي", "Familiar", "Familie", "ファミリー", "Familie", "Famiglia", "Família", "Aile", "家庭"],
    "Fantasy":["Fantastique", "خيال", "Fantasía", "Fantasy", "ファンタジー", "Fantasy", "Fantasy", "Fantasia", "Fantastik", "奇幻"],
    "History":["Histoire", "تاريخي", "Historia", "Historisch", "歴史", "Geschichte", "Storia", "História", "Tarih", "历史"],
    "Horror":["Horreur", "رعب", "Terror", "Horror", "ホラー", "Horror", "Horror", "Terror", "Korku", "恐怖"],
    "Music":["Musique", "موسيقى", "Música", "Muziek", "音楽", "Musik", "Musica", "Música", "Müzik", "音乐"],
    "Mystery":["Mystère", "غموض", "Misterio", "Mysterie", "ミステリー", "Mystery", "Mistero", "Mistério", "Gizem", "悬疑"],
    "Romance":["Romance", "رومانسي", "Romance", "Romantiek", "ロマンス", "Romantik", "Romantico", "Romance", "Romantik", "爱情"],
    "Sci-Fi":["Science-fiction", "خيال علمي", "Ciencia ficción", "Sciencefiction", "SF", "Science-Fiction", "Fantascienza", "Ficção científica", "Bilim kurgu", "科幻"],
    "Thriller":["Thriller", "تشويق", "Suspense", "Thriller", "スリラー", "Thriller", "Thriller", "Suspense", "Gerilim", "惊悚"],
    "War":["Guerre", "حرب", "Bélico", "Oorlog", "戦争", "Krieg", "Guerra", "Guerra", "Savaş", "战争"],
    "Western":["Western", "ويسترن", "Wéstern", "Western", "西部劇", "Western", "Western", "Faroeste", "Western", "西部"],
    "TV Movie":["Téléfilm", "فيلم تلفزيوني", "Película para TV", "Tv-film", "テレビ映画", "Fernsehfilm", "Film TV", "Filme para TV", "TV filmi", "电视电影"],
    "Kids":["Enfants", "أطفال", "Infantil", "Kinderen", "キッズ", "Kinder", "Bambini", "Infantil", "Çocuk", "儿童"],
    "News":["Actualités", "أخبار", "Noticias", "Nieuws", "ニュース", "Nachrichten", "Notizie", "Notícias", "Haber", "新闻"],
    "Reality":["Téléréalité", "تلفزيون الواقع", "Reality", "Reality", "リアリティ", "Reality-TV", "Reality", "Reality show", "Reality", "真人秀"],
    "Soap":["Feuilleton", "مسلسلات", "Telenovela", "Soap", "ソープオペラ", "Seifenoper", "Soap opera", "Novela", "Pembe dizi", "肥皂剧"],
    "Talk":["Talk-show", "حواري", "Programa de entrevistas", "Talkshow", "トーク番組", "Talkshow", "Talk show", "Programa de entrevistas", "Sohbet programı", "脱口秀"],
    "Action & Adventure":["Action et aventure", "أكشن ومغامرات", "Acción y aventura", "Actie en avontuur", "アクション・アドベンチャー", "Action & Abenteuer", "Azione e avventura", "Ação e aventura", "Aksiyon ve macera", "动作与冒险"],
    "Sci-Fi & Fantasy":["Science-fiction et fantastique", "خيال علمي وفانتازيا", "Ciencia ficción y fantasía", "Sciencefiction en fantasy", "SF・ファンタジー", "Science-Fiction & Fantasy", "Fantascienza e fantasy", "Ficção científica e fantasia", "Bilim kurgu ve fantastik", "科幻与奇幻"],
    "MOVIE":["FILM", "فيلم", "PELÍCULA", "FILM", "映画", "FILM", "FILM", "FILME", "FİLM", "电影"],
    "TV SERIES":["SÉRIE TV", "مسلسل تلفزيوني", "SERIE", "TV-SERIE", "テレビシリーズ", "SERIEN", "SERIE TV", "SÉRIES", "DİZİLER", "剧集"],
    "TV SHOW":["SÉRIE TV", "مسلسل تلفزيوني", "SERIE", "TV-SERIE", "テレビ番組", "SERIE", "SERIE TV", "SÉRIE", "DİZİ", "剧集"],
    "TV series":["Séries TV", "مسلسلات تلفزيونية", "Series", "Tv-series", "テレビシリーズ", "Serien", "Serie TV", "Séries", "Diziler", "剧集"],
    "Trending on":["Tendance sur", "الرائج على", "Tendencias en", "Trending op", "トレンド", "Im Trend auf", "Di tendenza su", "Em alta no", "Platformda popüler", "平台热门"],
    "Trending in":["Tendance à", "الرائج في", "Tendencias en", "Trending in", "トレンド", "Im Trend in", "Di tendenza in", "Em alta em", "Bölgede popüler", "地区热门"],
    "Top 10 rated":["Top 10 les mieux notés", "أفضل 10 تقييمًا", "Top 10 mejor valoradas", "Top 10 best beoordeeld", "高評価トップ10", "Top 10 nach Bewertung", "Top 10 più votati", "Top 10 mais bem avaliados", "En yüksek puanlı 10 yapım", "高分前十"],
    "Coming Soon":["Prochainement", "قريبًا", "Próximamente", "Binnenkort", "近日公開", "Demnächst", "Prossimamente", "Em breve", "Yakında", "即将上线"],
    "All":["Tout", "الكل", "Todo", "Alles", "すべて", "Alle", "Tutti", "Todos", "Tümü", "全部"],
    "Streaming favorites":["Favoris du streaming", "مفضلات البث", "Favoritos del streaming", "Streamingfavorieten", "人気の配信サービス", "Streaming-Favoriten", "Preferiti in streaming", "Favoritos do streaming", "Yayın favorileri", "流媒体精选"],
    "STREAMING FAVORITES":["FAVORIS DU STREAMING", "مفضلات البث", "FAVORITOS DEL STREAMING", "STREAMINGFAVORIETEN", "人気の配信サービス", "STREAMING-FAVORITEN", "PREFERITI IN STREAMING", "FAVORITOS DO STREAMING", "YAYIN FAVORİLERİ", "流媒体精选"],
    "A TO Z":["DE A À Z", "من الألف إلى الياء", "DE LA A A LA Z", "A TOT Z", "あいうえお順", "A BIS Z", "DALLA A ALLA Z", "DE A A Z", "A'DAN Z'YE", "按字母排序"],
    "No services found. Try another name.":["Aucun service trouvé. Essayez un autre nom.", "لم يتم العثور على خدمات. جرّب اسمًا آخر.", "No se encontraron servicios. Prueba con otro nombre.", "Geen diensten gevonden. Probeer een andere naam.", "サービスが見つかりません。別の名前をお試しください。", "Keine Dienste gefunden. Versuche einen anderen Namen.", "Nessun servizio trovato. Prova un altro nome.", "Nenhum serviço encontrado. Tente outro nome.", "Hizmet bulunamadı. Başka bir ad dene.", "未找到服务，请尝试其他名称。"],
    "Every service. One place.":["Tous vos services. Au même endroit.", "كل الخدمات. في مكان واحد.", "Todos tus servicios. En un solo lugar.", "Al je diensten. Op één plek.", "すべてのサービスを、ひとつの場所に。", "Alle Dienste. Ein Ort.", "Tutti i servizi. Un solo posto.", "Todos os serviços. Um só lugar.", "Tüm hizmetler. Tek bir yer.", "所有平台，尽在一处。"],
    "Browse what’s popular across streaming services.":["Découvrez les tendances des plateformes de streaming.", "تصفح أشهر المحتوى عبر منصات البث.", "Explora lo más popular de las plataformas de streaming.", "Ontdek wat populair is bij streamingdiensten.", "配信サービスで人気の作品をチェック。", "Entdecke beliebte Titel auf allen Streamingdiensten.", "Scopri i titoli popolari sui servizi streaming.", "Explore o que é popular nas plataformas de streaming.", "Yayın hizmetlerindeki popüler yapımlara göz at.", "发现各大流媒体平台的热门内容。"],
    "Find a streaming service":["Trouver un service de streaming", "ابحث عن خدمة بث", "Buscar un servicio de streaming", "Zoek een streamingdienst", "配信サービスを検索", "Streamingdienst finden", "Trova un servizio streaming", "Encontre um serviço de streaming", "Bir yayın hizmeti bul", "查找流媒体服务"],
    "Discover what to watch next, from the films everyone is talking about to the series you have not found yet.":["Découvrez quoi regarder ensuite, des films dont tout le monde parle aux séries que vous n’avez pas encore trouvées.", "اكتشف ما ستشاهده بعد ذلك، من الأفلام التي يتحدث عنها الجميع إلى المسلسلات التي لم تكتشفها بعد.", "Descubre qué ver después: desde las películas de las que todos hablan hasta las series que aún no has encontrado.", "Ontdek wat je hierna kunt kijken: van films waar iedereen over praat tot series die je nog niet hebt ontdekt.", "次に観る作品を見つけよう。話題の映画から、まだ出会っていないシリーズまで。", "Finde deinen nächsten Favoriten – von Filmen, über die alle sprechen, bis zu Serien, die du noch nicht kennst.", "Scopri cosa guardare, dai film di cui tutti parlano alle serie che non hai ancora trovato.", "Descubra o que assistir, dos filmes de que todos falam às séries que você ainda não conhece.", "Herkesin konuştuğu filmlerden henüz keşfetmediğin dizilere, sırada ne izleyeceğini bul.", "从备受热议的电影到尚未发现的剧集，找到下一部想看的作品。"],
    "Save a movie or show with the bookmark icon and it will be waiting here.":["Enregistrez un film ou une série avec l’icône de marque-page pour le retrouver ici.", "احفظ فيلمًا أو مسلسلًا باستخدام رمز الإشارة المرجعية ليظهر هنا.", "Guarda una película o serie con el icono de marcador y aparecerá aquí.", "Bewaar een film of serie met het bladwijzerpictogram; je vindt hem hier terug.", "ブックマークで映画やシリーズを保存すると、ここに表示されます。", "Speichere einen Film oder eine Serie mit dem Lesezeichen. Der Titel wartet dann hier auf dich.", "Salva un film o una serie con il segnalibro e lo ritroverai qui.", "Salve um filme ou série pelo ícone de marcador e ele estará aqui.", "Bir filmi veya diziyi yer imi simgesiyle kaydet, burada seni bekliyor olacak.", "点击书签保存电影或剧集，之后就能在这里找到。"],
    "Your cinema, your way":["Votre cinéma, à votre façon", "سينماك، كما تحب", "Tu cine, a tu manera", "Jouw bioscoop, op jouw manier", "あなたのシネマを、あなたらしく", "Dein Kino, deine Regeln", "Il tuo cinema, a modo tuo", "Seu cinema, do seu jeito", "Senin sineman, senin tarzın", "你的影院，你做主"],
    "All Your Favorite Platforms In One Place":["Toutes vos plateformes préférées au même endroit", "كل منصاتك المفضلة في مكان واحد", "Todas tus plataformas favoritas en un solo lugar", "Al je favoriete platforms op één plek", "お気に入りの配信サービスをひとつに", "Alle deine Lieblingsplattformen an einem Ort", "Tutte le tue piattaforme preferite in un solo posto", "Todas as suas plataformas favoritas em um só lugar", "Tüm favori platformların tek bir yerde", "你喜爱的平台，尽在一处"],
    "Anime":["Animés", "أنمي", "Anime", "Anime", "アニメ", "Anime", "Anime", "Anime", "Anime", "动漫"],
    "Live Sports":["Sports en direct", "رياضة مباشرة", "Deportes en directo", "Live sport", "スポーツ中継", "Live-Sport", "Sport in diretta", "Esportes ao vivo", "Canlı spor", "体育直播"],
    "Watchlist":["Liste de visionnage", "قائمة المشاهدة", "Lista de seguimiento", "Kijklijst", "ウォッチリスト", "Merkliste", "Lista da guardare", "Lista de desejos", "İzleme listesi", "待看片单"],
    "Platform collection":["Collection de la plateforme", "مجموعة المنصة", "Colección de la plataforma", "Platformcollectie", "配信サービスの作品", "Plattform-Kollektion", "Raccolta della piattaforma", "Coleção da plataforma", "Platform koleksiyonu", "平台片库"],
    "Loading popular movies…":["Chargement des films populaires…", "جارٍ تحميل الأفلام الشائعة…", "Cargando películas populares…", "Populaire films laden…", "人気の映画を読み込み中…", "Beliebte Filme werden geladen…", "Caricamento dei film popolari…", "Carregando filmes populares…", "Popüler filmler yükleniyor…", "正在加载热门电影…"],
    "Play now":["Regarder", "شاهد الآن", "Ver ahora", "Nu kijken", "今すぐ観る", "Jetzt abspielen", "Riproduci ora", "Reproduzir agora", "Şimdi oynat", "立即播放"],
    "Loading platforms…":["Chargement des plateformes…", "جارٍ تحميل المنصات…", "Cargando plataformas…", "Platforms laden…", "配信サービスを読み込み中…", "Plattformen werden geladen…", "Caricamento delle piattaforme…", "Carregando plataformas…", "Platformlar yükleniyor…", "正在加载平台…"],
    "Load more titles":["Charger plus de titres", "تحميل المزيد من العناوين", "Cargar más títulos", "Meer titels laden", "さらに作品を表示", "Weitere Titel laden", "Carica altri titoli", "Carregar mais títulos", "Daha fazla yapım yükle", "加载更多影片"],
    "Load more movies":["Charger plus de films", "تحميل المزيد من الأفلام", "Cargar más películas", "Meer films laden", "さらに映画を表示", "Weitere Filme laden", "Carica altri film", "Carregar mais filmes", "Daha fazla film yükle", "加载更多电影"],
    "Load more series":["Charger plus de séries", "تحميل المزيد من المسلسلات", "Cargar más series", "Meer series laden", "さらにシリーズを表示", "Weitere Serien laden", "Carica altre serie", "Carregar mais séries", "Daha fazla dizi yükle", "加载更多剧集"],
    "Load more":["Charger plus", "تحميل المزيد", "Cargar más", "Meer laden", "さらに表示", "Mehr laden", "Carica altro", "Carregar mais", "Daha fazla yükle", "加载更多"],
    "Show less":["Afficher moins", "عرض أقل", "Mostrar menos", "Minder tonen", "表示を減らす", "Weniger anzeigen", "Mostra meno", "Mostrar menos", "Daha az göster", "收起"],
    "Clear filters":["Effacer les filtres", "مسح عوامل التصفية", "Borrar filtros", "Filters wissen", "フィルターをクリア", "Filter löschen", "Cancella filtri", "Limpar filtros", "Filtreleri temizle", "清除筛选"],
    "Browse movies":["Parcourir les films", "تصفح الأفلام", "Explorar películas", "Films bekijken", "映画を探す", "Filme entdecken", "Esplora film", "Explorar filmes", "Filmlere göz at", "浏览电影"],
    "Some filter names could not load. Try again":["Certains filtres n’ont pas pu être chargés. Réessayez.", "تعذر تحميل بعض عوامل التصفية. حاول مرة أخرى.", "No se pudieron cargar algunos filtros. Inténtalo de nuevo.", "Sommige filters konden niet worden geladen. Probeer opnieuw.", "一部のフィルターを読み込めませんでした。もう一度お試しください。", "Einige Filternamen konnten nicht geladen werden. Erneut versuchen", "Impossibile caricare alcuni filtri. Riprova", "Não foi possível carregar alguns filtros. Tente novamente", "Bazı filtre adları yüklenemedi. Tekrar dene", "部分筛选名称未能加载，请重试"],
    "LOADING TITLES":["CHARGEMENT DES TITRES", "جارٍ تحميل العناوين", "CARGANDO TÍTULOS", "TITELS LADEN", "作品を読み込み中", "TITEL WERDEN GELADEN", "CARICAMENTO DEI TITOLI", "CARREGANDO TÍTULOS", "YAPIMLAR YÜKLENİYOR", "正在加载影片"],
    "Finding your next watch… Try again":["Recherche de votre prochain programme… Réessayez.", "جارٍ البحث عن مشاهدتك التالية… حاول مرة أخرى.", "Buscando qué ver… Inténtalo de nuevo.", "Je volgende kijktip zoeken… Probeer opnieuw.", "次に観る作品を検索中…もう一度お試しください", "Dein nächster Film wird gesucht… Erneut versuchen", "Cerchiamo cosa farti guardare… Riprova", "Procurando o que assistir… Tente novamente", "Sırada ne izleyeceğin aranıyor… Tekrar dene", "正在寻找好片…请重试"],
    "Details":["Détails", "التفاصيل", "Detalles", "Details", "詳細", "Details", "Dettagli", "Detalhes", "Ayrıntılar", "详情"],
    "View details":["Voir les détails", "عرض التفاصيل", "Ver detalles", "Details bekijken", "詳細を見る", "Details ansehen", "Vedi dettagli", "Ver detalhes", "Ayrıntıları gör", "查看详情"],
    "You’re all caught up.":["Vous êtes à jour.", "لقد وصلت إلى أحدث العناوين.", "Ya estás al día.", "Je bent helemaal bij.", "すべてチェックしました。", "Du bist auf dem neuesten Stand.", "Hai visto tutto.", "Você está em dia.", "Hepsini gördün.", "已浏览全部内容。"],
    "Scroll left":["Faire défiler à gauche", "التمرير لليسار", "Desplazar a la izquierda", "Naar links scrollen", "左にスクロール", "Nach links scrollen", "Scorri a sinistra", "Rolar para a esquerda", "Sola kaydır", "向左滚动"],
    "Scroll right":["Faire défiler à droite", "التمرير لليمين", "Desplazar a la derecha", "Naar rechts scrollen", "右にスクロール", "Nach rechts scrollen", "Scorri a destra", "Rolar para a direita", "Sağa kaydır", "向右滚动"],
    "Title A–Z":["Titre A–Z", "العنوان أ–ي", "Título A–Z", "Titel A–Z", "タイトル A–Z", "Titel A–Z", "Titolo A–Z", "Título A–Z", "Yapım A–Z", "标题 A–Z"],
    "Most voted":["Les plus votés", "الأكثر تصويتًا", "Más votados", "Meeste stemmen", "投票数順", "Meiste Bewertungen", "Più votati", "Mais votados", "En çok oy alan", "最多人评分"],
    "9 and above":["9 et plus", "9 فأعلى", "9 o más", "9 en hoger", "9以上", "9 und höher", "9 e oltre", "9 ou mais", "9 ve üzeri", "9 分及以上"],
    "8 and above":["8 et plus", "8 فأعلى", "8 o más", "8 en hoger", "8以上", "8 und höher", "8 e oltre", "8 ou mais", "8 ve üzeri", "8 分及以上"],
    "7 and above":["7 et plus", "7 فأعلى", "7 o más", "7 en hoger", "7以上", "7 und höher", "7 e oltre", "7 ou mais", "7 ve üzeri", "7 分及以上"],
    "6 and above":["6 et plus", "6 فأعلى", "6 o más", "6 en hoger", "6以上", "6 und höher", "6 e oltre", "6 ou mais", "6 ve üzeri", "6 分及以上"],
    "5 and above":["5 et plus", "5 فأعلى", "5 o más", "5 en hoger", "5以上", "5 und höher", "5 e oltre", "5 ou mais", "5 ve üzeri", "5 分及以上"],
    "4 and above":["4 et plus", "4 فأعلى", "4 o más", "4 en hoger", "4以上", "4 und höher", "4 e oltre", "4 ou mais", "4 ve üzeri", "4 分及以上"],
    "3 and above":["3 et plus", "3 فأعلى", "3 o más", "3 en hoger", "3以上", "3 und höher", "3 e oltre", "3 ou mais", "3 ve üzeri", "3 分及以上"],
    "2 and above":["2 et plus", "2 فأعلى", "2 o más", "2 en hoger", "2以上", "2 und höher", "2 e oltre", "2 ou mais", "2 ve üzeri", "2 分及以上"],
    "1 and above":["1 et plus", "1 فأعلى", "1 o más", "1 en hoger", "1以上", "1 und höher", "1 e oltre", "1 ou mais", "1 ve üzeri", "1 分及以上"],
    "More sorts":["Autres tris", "خيارات ترتيب أخرى", "Más opciones de orden", "Meer sorteringen", "その他の並べ替え", "Weitere Sortierungen", "Altri ordinamenti", "Mais ordenações", "Diğer sıralamalar", "更多排序"],
    "Skip to titles":["Aller aux titres", "انتقل إلى العناوين", "Ir a los títulos", "Naar titels", "作品へ移動", "Zu den Titeln springen", "Vai ai titoli", "Ir para os títulos", "Yapımlara geç", "跳转到影片"],
    "Fresh arrivals":["Nouveautés", "أحدث الإضافات", "Novedades", "Nieuw binnen", "新着", "Neu eingetroffen", "Novità", "Novidades", "Yeni gelenler", "最新上架"],
    "FRESH ARRIVALS":["NOUVEAUTÉS", "أحدث الإضافات", "NOVEDADES", "NIEUW BINNEN", "新着", "NEU EINGETROFFEN", "NOVITÀ", "NOVIDADES", "YENİ GELENLER", "最新上架"],
    "CRITICS & FANS":["CRITIQUE ET PUBLIC", "النقاد والجمهور", "CRÍTICA Y FANS", "CRITICI EN FANS", "批評家とファン", "KRITIKER & FANS", "CRITICI E FAN", "CRÍTICOS E FÃS", "ELEŞTİRMENLER VE HAYRANLAR", "影评人与影迷"],
    "JUST RELEASED":["NOUVELLEMENT SORTIS", "صدر حديثًا", "RECIÉN ESTRENADO", "NET VERSCHENEN", "新作", "GERADE ERSCHIENEN", "APPENA USCITI", "RECÉM-LANÇADOS", "YENİ YAYINLANDI", "最新发布"],
    "WORTH A LOOK":["À DÉCOUVRIR", "يستحق المشاهدة", "MERECE LA PENA", "DE MOEITE WAARD", "注目の作品", "EINEN BLICK WERT", "DA SCOPRIRE", "VALE A PENA", "GÖZ ATMAYA DEĞER", "值得一看"],
    "BROWSE THE COLLECTION":["PARCOURIR LA COLLECTION", "تصفح المجموعة", "EXPLORAR LA COLECCIÓN", "COLLECTIE BEKIJKEN", "コレクションを見る", "KOLLEKTION ANSEHEN", "ESPLORA LA RACCOLTA", "EXPLORE A COLEÇÃO", "KOLEKSİYONA GÖZ AT", "浏览片库"],
    "Search this platform":["Rechercher sur cette plateforme", "ابحث في هذه المنصة", "Buscar en esta plataforma", "Zoek op dit platform", "このサービスを検索", "Diese Plattform durchsuchen", "Cerca su questa piattaforma", "Buscar nesta plataforma", "Bu platformda ara", "搜索此平台"],
    "Back to title":["Retour au titre", "العودة إلى العنوان", "Volver al título", "Terug naar titel", "作品に戻る", "Zurück zum Titel", "Torna al titolo", "Voltar ao título", "Yapıma dön", "返回影片"],
    "More like this":["Dans le même genre", "المزيد من هذا النوع", "Más como esto", "Meer zoals dit", "似ている作品", "Ähnliche Titel", "Altri titoli simili", "Mais como este", "Benzer yapımlar", "相似推荐"],
    "Trailers & teasers":["Bandes-annonces et teasers", "إعلانات ومقاطع تشويقية", "Tráilers y avances", "Trailers en teasers", "予告編・ティーザー", "Trailer & Teaser", "Trailer e teaser", "Trailers e prévias", "Fragmanlar ve tanıtımlar", "预告片与先导片"],
    "Cast & crew":["Distribution et équipe", "طاقم التمثيل والعمل", "Reparto y equipo", "Cast en crew", "キャスト・スタッフ", "Besetzung & Team", "Cast e troupe", "Elenco e equipe", "Oyuncular ve ekip", "演职人员"],
    "Starring":["Avec", "بطولة", "Reparto", "Met", "出演", "Mit", "Con", "Estrelando", "Oyuncular", "主演"],
    "Creative team":["Équipe créative", "الفريق الإبداعي", "Equipo creativo", "Creatief team", "クリエイティブチーム", "Kreativteam", "Team creativo", "Equipe criativa", "Yaratıcı ekip", "主创团队"],
    "THE COMPLETE STORY":["L’HISTOIRE COMPLÈTE", "القصة الكاملة", "LA HISTORIA COMPLETA", "HET COMPLETE VERHAAL", "ストーリーを詳しく", "DIE GANZE GESCHICHTE", "LA STORIA COMPLETA", "A HISTÓRIA COMPLETA", "HİKÂYENİN TAMAMI", "完整故事"],
    "KEEP WATCHING":["À SUIVRE", "واصل المشاهدة", "SIGUE VIENDO", "KIJK VERDER", "続きを見る", "WEITERSCHAUEN", "CONTINUA A GUARDARE", "CONTINUE ASSISTINDO", "İZLEMEYE DEVAM ET", "继续观看"],
    "PICKED FOR YOU":["CHOISI POUR VOUS", "اخترنا لك", "SELECCIONADO PARA TI", "VOOR JOU GEKOZEN", "あなたへのおすすめ", "FÜR DICH AUSGEWÄHLT", "SCELTI PER TE", "ESCOLHIDOS PARA VOCÊ", "SENİN İÇİN SEÇİLDİ", "为你精选"],
    "You might also like":["Vous aimerez aussi", "قد يعجبك أيضًا", "También te puede gustar", "Misschien vind je dit ook leuk", "こちらもおすすめ", "Das könnte dir auch gefallen", "Potrebbe piacerti anche", "Você também pode gostar", "Bunları da beğenebilirsin", "你可能也喜欢"],
    "About this viewing order":["À propos de cet ordre de visionnage", "حول ترتيب المشاهدة هذا", "Acerca de este orden", "Over deze kijkvolgorde", "この視聴順について", "Über diese Reihenfolge", "Informazioni su questo ordine", "Sobre esta ordem de exibição", "Bu izleme sırası hakkında", "关于此观看顺序"],
    "Watch in chronological order":["Regarder dans l’ordre chronologique", "شاهد بالترتيب الزمني", "Ver en orden cronológico", "Bekijk in chronologische volgorde", "時系列順に観る", "In chronologischer Reihenfolge ansehen", "Guarda in ordine cronologico", "Assista em ordem cronológica", "Kronolojik sırayla izle", "按时间顺序观看"],
    "Getting your title ready.":["Préparation de votre titre.", "جارٍ تجهيز مشاهدتك.", "Preparando tu título.", "Je titel wordt klaargezet.", "作品を準備しています。", "Dein Titel wird vorbereitet.", "Preparazione del titolo.", "Preparando seu título.", "Yapımın hazırlanıyor.", "正在准备影片。"],
    "Opening available offers…":["Ouverture des offres disponibles…", "جارٍ فتح العروض المتاحة…", "Abriendo las ofertas disponibles…", "Beschikbare aanbiedingen openen…", "利用可能なオファーを開いています…", "Verfügbare Angebote werden geöffnet…", "Apertura delle offerte disponibili…", "Abrindo as ofertas disponíveis…", "Mevcut teklifler açılıyor…", "正在打开可用任务…"],
    "Let’s try that again.":["Réessayons.", "لنحاول مرة أخرى.", "Intentémoslo de nuevo.", "Laten we het opnieuw proberen.", "もう一度お試しください。", "Versuchen wir es noch einmal.", "Riproviamo.", "Vamos tentar novamente.", "Tekrar deneyelim.", "请重试。"],
    "The offers could not be opened. Please try again.":["Les offres n’ont pas pu être ouvertes. Réessayez.", "تعذر فتح العروض. يرجى المحاولة مجددًا.", "No se pudieron abrir las ofertas. Inténtalo de nuevo.", "De aanbiedingen konden niet worden geopend. Probeer opnieuw.", "オファーを開けませんでした。もう一度お試しください。", "Die Angebote konnten nicht geöffnet werden. Versuche es erneut.", "Impossibile aprire le offerte. Riprova.", "Não foi possível abrir as ofertas. Tente novamente.", "Teklifler açılamadı. Tekrar dene.", "无法打开任务，请重试。"],
    "The offers could not be loaded. Please try again.":["Les offres n’ont pas pu être chargées. Réessayez.", "تعذر تحميل العروض. يرجى المحاولة مجددًا.", "No se pudieron cargar las ofertas. Inténtalo de nuevo.", "De aanbiedingen konden niet worden geladen. Probeer opnieuw.", "オファーを読み込めませんでした。もう一度お試しください。", "Die Angebote konnten nicht geladen werden. Versuche es erneut.", "Impossibile caricare le offerte. Riprova.", "Não foi possível carregar as ofertas. Tente novamente.", "Teklifler yüklenemedi. Tekrar dene.", "无法加载任务，请重试。"],
    "Back to browsing":["Retour à la navigation", "العودة للتصفح", "Volver a explorar", "Terug naar bladeren", "作品を探すに戻る", "Zurück zum Entdecken", "Torna a esplorare", "Voltar a explorar", "Göz atmaya dön", "返回浏览"],
    "Choose a movie or series to open its offers.":["Choisissez un film ou une série pour ouvrir ses offres.", "اختر فيلمًا أو مسلسلًا لفتح عروضه.", "Elige una película o serie para abrir sus ofertas.", "Kies een film of serie om de aanbiedingen te openen.", "映画やシリーズを選んでオファーを開いてください。", "Wähle einen Film oder eine Serie, um die Angebote zu öffnen.", "Scegli un film o una serie per aprire le offerte.", "Escolha um filme ou série para abrir as ofertas.", "Teklifleri açmak için bir film veya dizi seç.", "请选择电影或剧集以打开任务。"],
    "Offer locker":["Accès par offre", "صفحة عروض المشاهدة", "Acceso mediante ofertas", "Toegang via aanbiedingen", "オファーによる視聴解除", "Angebotsfreischaltung", "Accesso tramite offerte", "Acesso por ofertas", "Teklif ile erişim", "任务解锁"],
    "CONTINUE WATCHING":["CONTINUER À REGARDER", "واصل المشاهدة", "SEGUIR VIENDO", "VERDER KIJKEN", "視聴を続ける", "WEITERSCHAUEN", "CONTINUA A GUARDARE", "CONTINUE ASSISTINDO", "İZLEMEYE DEVAM ET", "继续观看"],
    "Your selected title":["Votre titre sélectionné", "العنوان الذي اخترته", "Tu título seleccionado", "Je gekozen titel", "選択した作品", "Dein ausgewählter Titel", "Il titolo selezionato", "Seu título selecionado", "Seçtiğin yapım", "你选择的影片"],
    "AD OFFERS":["OFFRES PUBLICITAIRES", "عروض المعلنين", "OFERTAS PUBLICITARIAS", "ADVERTENTIEAANBIEDINGEN", "広告オファー", "WERBEANGEBOTE", "OFFERTE PUBBLICITARIE", "OFERTAS PUBLICITÁRIAS", "REKLAM TEKLİFLERİ", "广告任务"],
    "Offer progress":["Progression de l’offre", "تقدم العرض", "Progreso de la oferta", "Voortgang van de aanbieding", "オファーの進行状況", "Angebotsfortschritt", "Avanzamento dell’offerta", "Progresso da oferta", "Teklif ilerlemesi", "任务进度"],
    "Choose an offer":["Choisissez une offre", "اختر عرضًا", "Elige una oferta", "Kies een aanbieding", "オファーを選択", "Angebot auswählen", "Scegli un’offerta", "Escolha uma oferta", "Bir teklif seç", "选择任务"],
    "Complete it":["Terminez-la", "أكمله", "Complétala", "Voltooi de aanbieding", "条件を完了", "Abschließen", "Completala", "Conclua a oferta", "Tamamla", "完成要求"],
    "Watch":["Regardez", "شاهد", "Ver", "Kijken", "視聴する", "Ansehen", "Guarda", "Assistir", "İzle", "观看"],
    "ONE MORE STEP":["ENCORE UNE ÉTAPE", "خطوة واحدة متبقية", "UN PASO MÁS", "NOG ÉÉN STAP", "あと一歩", "NUR NOCH EIN SCHRITT", "ANCORA UN PASSO", "MAIS UM PASSO", "BİR ADIM DAHA", "只差一步"],
    "Choose an advertiser offer and complete its requirements to unlock this title.":["Choisissez une offre d’un annonceur et remplissez ses conditions pour accéder à ce titre.", "اختر عرضًا من أحد المعلنين وأكمل متطلباته لفتح هذا العنوان.", "Elige una oferta de un anunciante y cumple sus requisitos para desbloquear este título.", "Kies een aanbieding en voldoe aan de voorwaarden om deze titel te ontgrendelen.", "広告主のオファーを選び、条件を完了してこの作品を視聴可能にしてください。", "Wähle ein Werbeangebot und erfülle dessen Bedingungen, um diesen Titel freizuschalten.", "Scegli un’offerta pubblicitaria e completa i requisiti per sbloccare questo titolo.", "Escolha uma oferta de um anunciante e cumpra os requisitos para liberar este título.", "Bu yapımın kilidini açmak için bir reklam teklifi seç ve gereksinimlerini tamamla.", "选择广告主任务并完成其要求，即可解锁此影片。"],
    "Waiting for advertiser confirmation":["En attente de confirmation de l’annonceur", "بانتظار تأكيد المعلن", "Esperando la confirmación del anunciante", "Wachten op bevestiging van de adverteerder", "広告主の確認を待っています", "Warten auf die Bestätigung des Werbetreibenden", "In attesa della conferma dell’inserzionista", "Aguardando confirmação do anunciante", "Reklamveren onayı bekleniyor", "正在等待广告主确认"],
    "Keep this tab open while you complete your offer":["Gardez cet onglet ouvert pendant que vous terminez l’offre", "أبقِ علامة التبويب هذه مفتوحة أثناء إكمال العرض", "Mantén esta pestaña abierta mientras completas la oferta", "Houd dit tabblad open terwijl je de aanbieding voltooit", "オファーの完了中はこのタブを開いたままにしてください", "Lass diesen Tab geöffnet, während du das Angebot abschließt", "Tieni aperta questa scheda mentre completi l’offerta", "Mantenha esta aba aberta enquanto conclui a oferta", "Teklifi tamamlarken bu sekmeyi açık tut", "完成任务期间，请保持此标签页打开"],
    "Completion opens an external website. Review each advertiser’s requirements and any charges before choosing.":["L’offre ouvre un site externe. Vérifiez les conditions et les frais éventuels de chaque annonceur avant de choisir.", "يفتح العرض موقعًا خارجيًا. راجع متطلبات كل معلن وأي رسوم قبل الاختيار.", "La oferta abre un sitio externo. Revisa los requisitos y posibles cargos de cada anunciante antes de elegir.", "De aanbieding opent een externe website. Controleer vooraf de voorwaarden en eventuele kosten van de adverteerder.", "外部サイトが開きます。選択前に各広告主の条件や料金をご確認ください。", "Das Angebot öffnet eine externe Website. Prüfe vor der Auswahl die Bedingungen und mögliche Kosten.", "L’offerta apre un sito esterno. Verifica i requisiti e gli eventuali costi prima di scegliere.", "A oferta abre um site externo. Confira os requisitos e possíveis cobranças antes de escolher.", "Teklif harici bir site açar. Seçmeden önce reklamverenin gereksinimlerini ve olası ücretleri incele.", "任务将打开外部网站。选择前请查看广告主的要求及可能产生的费用。"],
    "Review the advertiser’s requirements":["Consultez les conditions de l’annonceur", "راجع متطلبات المعلن", "Revisa los requisitos del anunciante", "Bekijk de voorwaarden van de adverteerder", "広告主の条件を確認", "Bedingungen des Werbetreibenden prüfen", "Leggi i requisiti dell’inserzionista", "Confira os requisitos do anunciante", "Reklamverenin gereksinimlerini incele", "查看广告主要求"],
    "Offer selected":["Offre sélectionnée", "تم اختيار العرض", "Oferta seleccionada", "Aanbieding gekozen", "オファーを選択済み", "Angebot ausgewählt", "Offerta selezionata", "Oferta selecionada", "Teklif seçildi", "已选择任务"],
    "Completed":["Terminé", "مكتمل", "Completada", "Voltooid", "完了", "Abgeschlossen", "Completata", "Concluída", "Tamamlandı", "已完成"],
    "Opening player":["Ouverture du lecteur", "جارٍ فتح المشغل", "Abriendo el reproductor", "Speler openen", "プレーヤーを開いています", "Player wird geöffnet", "Apertura del lettore", "Abrindo o reprodutor", "Oynatıcı açılıyor", "正在打开播放器"],
    "Offer opened":["Offre ouverte", "تم فتح العرض", "Oferta abierta", "Aanbieding geopend", "オファーを開きました", "Angebot geöffnet", "Offerta aperta", "Oferta aberta", "Teklif açıldı", "已打开任务"],
    "Awaiting confirmation":["En attente de confirmation", "بانتظار التأكيد", "Esperando confirmación", "Wachten op bevestiging", "確認待ち", "Warten auf Bestätigung", "In attesa di conferma", "Aguardando confirmação", "Onay bekleniyor", "等待确认"],
    "Completion confirmed. Continuing…":["Offre confirmée. Poursuite…", "تم تأكيد الإكمال. جارٍ المتابعة…", "Finalización confirmada. Continuando…", "Voltooiing bevestigd. Doorgaan…", "完了が確認されました。続行しています…", "Abschluss bestätigt. Weiter geht’s…", "Completamento confermato. Proseguimento…", "Conclusão confirmada. Continuando…", "Tamamlandığı onaylandı. Devam ediliyor…", "已确认完成，正在继续…"],
    "Offer opened. Waiting for advertiser confirmation.":["Offre ouverte. En attente de confirmation de l’annonceur.", "تم فتح العرض. بانتظار تأكيد المعلن.", "Oferta abierta. Esperando la confirmación del anunciante.", "Aanbieding geopend. Wachten op bevestiging van de adverteerder.", "オファーを開きました。広告主の確認を待っています。", "Angebot geöffnet. Warten auf die Bestätigung des Werbetreibenden.", "Offerta aperta. In attesa della conferma dell’inserzionista.", "Oferta aberta. Aguardando confirmação do anunciante.", "Teklif açıldı. Reklamveren onayı bekleniyor.", "已打开任务，正在等待广告主确认。"],
    "Choose an offer to get started":["Choisissez une offre pour commencer", "اختر عرضًا للبدء", "Elige una oferta para empezar", "Kies een aanbieding om te beginnen", "オファーを選んで開始", "Wähle ein Angebot, um zu beginnen", "Scegli un’offerta per iniziare", "Escolha uma oferta para começar", "Başlamak için bir teklif seç", "选择任务以开始"],
    "Scroll offers":["Faire défiler les offres", "تمرير العروض", "Desplazar ofertas", "Door aanbiedingen scrollen", "オファーをスクロール", "Angebote scrollen", "Scorri le offerte", "Rolar ofertas", "Teklifleri kaydır", "滚动任务列表"],
    "New Movies":["Nouveaux films","أفلام جديدة","Nuevas películas","Nieuwe films","新着映画","Neue Filme","Nuovi film","Novos filmes","Yeni filmler","新电影"],
    "Popular Now":["Populaire en ce moment","الرائج الآن","Popular ahora","Nu populair","今人気","Jetzt beliebt","Popolari ora","Em alta agora","Şu anda popüler","当前热门"],
    "Saved":["Enregistrés","المحفوظات","Guardados","Opgeslagen","保存済み","Gespeichert","Salvati","Salvos","Kaydedilenler","已收藏"],
    "Continue Watching":["Reprendre la lecture","متابعة المشاهدة","Seguir viendo","Verder kijken","視聴を続ける","Weiterschauen","Continua a guardare","Continuar assistindo","İzlemeye devam et","继续观看"],
    "Browse by genre":["Parcourir par genre","تصفح حسب النوع","Explorar por género","Bladeren op genre","ジャンルから探す","Nach Genre stöbern","Esplora per genere","Explorar por gênero","Türe göre göz at","按类型浏览"],
    "How to Watch":["Ordre de visionnage","ترتيب المشاهدة","Orden de visionado","Kijkvolgorde","視聴順","Reihenfolge zum Anschauen","Ordine di visione","Ordem para assistir","İzleme sırası","观看顺序"],
    "RUNTIME":["DURÉE","المدة","DURACIÓN","SPEELDUUR","上映時間","LAUFZEIT","DURATA","DURAÇÃO","SÜRE","片长"],
    "RELEASE DATE":["DATE DE SORTIE","تاريخ الإصدار","FECHA DE ESTRENO","RELEASEDATUM","公開日","VERÖFFENTLICHUNG","DATA DI USCITA","DATA DE ESTREIA","YAYIN TARİHİ","上映日期"],
    "Your next scene awaits":["Votre prochaine scène vous attend","مشهدك التالي بانتظارك","Tu próxima escena te espera","Je volgende scène wacht op je","次のシーンが待っています","Deine nächste Szene wartet","La tua prossima scena ti aspetta","Sua próxima cena espera por você","Sıradaki sahne seni bekliyor","下一幕等着你"],
    "Help {Flix4day} avoid {copyright issues} by completing":[
      "Aidez {Flix4day} à éviter les {problèmes de droits d’auteur} en complétant",
      "ساعد {Flix4day} على تجنّب {مشاكل حقوق النشر} بإكمال",
      "Ayuda a {Flix4day} a evitar {problemas de derechos de autor} completando",
      "Help {Flix4day} {auteursrechtproblemen} te voorkomen door",
      "{Flix4day}が{著作権に関する問題}を避けられるよう、以下から",
      "Hilf {Flix4day}, {Urheberrechtsprobleme} zu vermeiden, indem du",
      "Aiuta {Flix4day} a evitare {problemi di copyright} completando",
      "Ajude a {Flix4day} a evitar {problemas de direitos autorais} concluindo",
      "{Flix4day}’in {telif hakkı sorunlarından} kaçınmasına yardımcı olmak için aşağıdaki",
      "请帮助 {Flix4day} 避免{版权问题}，完成下方的",
    ],
    "one offer":["une offre","عرض واحد","una oferta","één aanbieding","オファーを1件","ein Angebot","un’offerta","uma oferta","tekliflerden birini","一项优惠任务"],
    "below. Once your offer completion is {confirmed}, you can {continue} watching":[
      "ci-dessous. Une fois l’offre {confirmée} comme complétée, vous pourrez {reprendre} le visionnage de",
      "أدناه. بعد {تأكيد} إكمال العرض، يمكنك {متابعة} مشاهدة",
      "de abajo. Cuando se {confirme} que completaste la oferta, podrás {seguir} viendo",
      "hieronder af te ronden. Zodra is {bevestigd} dat je de aanbieding hebt voltooid, kun je {verder} kijken naar",
      "完了してください。完了が{確認}された後、視聴を{再開}できる作品：",
      "unten abschließt. Sobald der Abschluss {bestätigt} ist, kannst du hier {weiterschauen}:",
      "qui sotto. Dopo la {conferma} del completamento dell’offerta, potrai {continuare} a guardare",
      "abaixo. Após a {confirmação} da conclusão da oferta, você poderá {continuar} assistindo a",
      "tamamla. Tamamladığın {doğrulandığında} şu yapımı izlemeye {devam} edebilirsin:",
      "。{确认}你已完成任务后，你可以{继续}观看",
    ],
    "this title":["ce titre","هذا العمل","este título","deze titel","この作品","diesen Titel","questo titolo","este título","bu yapımı","此影片"],
    "Complete one advertiser offer. Once confirmed, you will be redirected to your movie.":["Terminez une offre publicitaire. Après confirmation, vous serez redirigé vers votre film.","أكمل عرضًا واحدًا من أحد المعلنين. بعد التأكيد، سيتم توجيهك إلى الفيلم.","Completa una oferta publicitaria. Tras la confirmación, se te redirigirá a tu película.","Rond één advertentieaanbieding af. Na bevestiging ga je naar je film.","広告オファーを1件完了してください。確認後、映画に移動します。","Schließe ein Werbeangebot ab. Nach der Bestätigung gelangst du zu deinem Film.","Completa un’offerta pubblicitaria. Dopo la conferma, passerai al film.","Conclua uma oferta de anunciante. Após a confirmação, você será redirecionado ao filme.","Bir reklamveren teklifini tamamla. Onaydan sonra filmine yönlendirileceksin.","完成一个广告优惠。确认后将跳转到影片。"],
    "Complete one advertiser offer. Once confirmed, you will be redirected to your series.":["Terminez une offre publicitaire. Après confirmation, vous serez redirigé vers votre série.","أكمل عرضًا واحدًا من أحد المعلنين. بعد التأكيد، سيتم توجيهك إلى المسلسل.","Completa una oferta publicitaria. Tras la confirmación, se te redirigirá a tu serie.","Rond één advertentieaanbieding af. Na bevestiging ga je naar je serie.","広告オファーを1件完了してください。確認後、シリーズに移動します。","Schließe ein Werbeangebot ab. Nach der Bestätigung gelangst du zu deiner Serie.","Completa un’offerta pubblicitaria. Dopo la conferma, passerai alla serie.","Conclua uma oferta de anunciante. Após a confirmação, você será redirecionado à série.","Bir reklamveren teklifini tamamla. Onaydan sonra dizine yönlendirileceksin.","完成一个广告优惠。确认后将跳转到剧集。"],
  };
  const extraLabels = {
    "ar": {
      "Search results": "نتائج البحث",
      "Find movies and TV shows.": "ابحث عن الأفلام والمسلسلات.",
      "Some filter names could not load.": "تعذّر تحميل أسماء بعض عوامل التصفية.",
      "Finding your next watch…": "جارٍ البحث عمّا يمكنك مشاهدته…",
      "Finding titles…": "جارٍ البحث عن العناوين…",
      "Loading the collection…": "جارٍ تحميل المجموعة…",
      "No titles match these filters.": "لا توجد عناوين تطابق عوامل التصفية.",
      "FEATURED ON YOUR SERVICE": "مختارات من المنصة",
      "Your next favorite.": "عملك المفضل القادم.",
      "Discover the movies and shows available on this streaming service.": "اكتشف الأفلام والمسلسلات المتاحة على هذه المنصة.",
      "STREAMING ON": "متاح للمشاهدة على",
      "Loading service…": "جارٍ تحميل المنصة…",
      "Finding movies and TV shows": "جارٍ البحث عن الأفلام والمسلسلات",
      "Catalog": "المكتبة",
      "Loading this platform…": "جارٍ تحميل هذه المنصة…",
      "New on": "الجديد على",
      "Top 10 on": "أفضل 10 على",
      "releases": "إصدارات",
      "Back to all streaming services": "العودة إلى جميع منصات البث",
      "Every service.": "كل المنصات.",
      "One place.": "في مكان واحد.",
      "Loading streaming services…": "جارٍ تحميل منصات البث…",
      "Search services": "البحث عن منصة",
      "App page navigation": "التنقل في صفحة التطبيق",
      "Back to website": "العودة إلى الموقع",
      "Get the app": "احصل على التطبيق",
      "Get Flix4day": "احصل على Flix4day",
      "THE FLIX4DAY APP": "تطبيق Flix4day",
      "Your next watch.": "مشاهدتك القادمة.",
      "Always with you.": "معك دائمًا.",
      "Big-screen discovery.": "اكتشف عالم السينما.",
      "Made for the screen in your hand.": "مصمّم لشاشة هاتفك.",
      "Explore movies and TV shows, find your favorite platforms, and keep your next great watch one tap away.": "استكشف الأفلام والمسلسلات، واعثر على منصاتك المفضّلة، واجعل مشاهدتك التالية على بُعد نقرة.",
      "Explore Flix4day": "استكشف Flix4day",
      "Coming soon": "قريبًا",
      "One tap closer.": "على بُعد نقرة.",
      "Before you press play.": "قبل أن تضغط تشغيل.",
      "Where can I download the app?": "أين يمكنني تنزيل التطبيق؟",
      "Which devices will be supported?": "ما الأجهزة التي سيدعمها التطبيق؟",
      "How does My List work on the website?": "كيف تعمل قائمتي على الموقع؟",
      "Can I use Flix4day without installing it?": "هل يمكنني استخدام Flix4day دون تثبيته؟",
      "Continue in browser": "تابع في المتصفح",
      "Skip to content": "انتقل إلى المحتوى"
    },
    "fr": {
      "Search results": "Résultats de recherche",
      "Find movies and TV shows.": "Trouvez des films et des séries.",
      "Some filter names could not load.": "Certains noms de filtres n’ont pas pu être chargés.",
      "Finding your next watch…": "Recherche de votre prochain programme…",
      "Finding titles…": "Recherche de titres…",
      "Loading the collection…": "Chargement de la collection…",
      "No titles match these filters.": "Aucun titre ne correspond à ces filtres.",
      "FEATURED ON YOUR SERVICE": "À LA UNE SUR VOTRE PLATEFORME",
      "Your next favorite.": "Votre prochain coup de cœur.",
      "Discover the movies and shows available on this streaming service.": "Découvrez les films et séries disponibles sur cette plateforme.",
      "STREAMING ON": "DIFFUSÉ SUR",
      "Loading service…": "Chargement de la plateforme…",
      "Finding movies and TV shows": "Recherche de films et de séries",
      "Catalog": "Catalogue",
      "Loading this platform…": "Chargement de cette plateforme…",
      "New on": "Nouveautés sur",
      "Top 10 on": "Top 10 sur",
      "releases": "sorties",
      "Back to all streaming services": "Retour à toutes les plateformes",
      "Every service.": "Toutes les plateformes.",
      "One place.": "Au même endroit.",
      "Loading streaming services…": "Chargement des plateformes…",
      "Search services": "Rechercher une plateforme",
      "App page navigation": "Navigation de la page de l’application",
      "Back to website": "Retour au site",
      "Get the app": "Obtenir l’application",
      "Get Flix4day": "Obtenir Flix4day",
      "THE FLIX4DAY APP": "L’APPLICATION FLIX4DAY",
      "Your next watch.": "Votre prochain programme.",
      "Always with you.": "Toujours avec vous.",
      "Big-screen discovery.": "Découvrez le cinéma en grand.",
      "Made for the screen in your hand.": "Conçu pour votre téléphone.",
      "Explore movies and TV shows, find your favorite platforms, and keep your next great watch one tap away.": "Découvrez des films et séries, retrouvez vos plateformes préférées et accédez à votre prochain programme en un geste.",
      "Explore Flix4day": "Explorer Flix4day",
      "Coming soon": "Bientôt disponible",
      "One tap closer.": "À portée de main.",
      "Before you press play.": "Avant de lancer la lecture.",
      "Where can I download the app?": "Où télécharger l’application ?",
      "Which devices will be supported?": "Quels appareils seront compatibles ?",
      "How does My List work on the website?": "Comment fonctionne Ma liste sur le site ?",
      "Can I use Flix4day without installing it?": "Puis-je utiliser Flix4day sans l’installer ?",
      "Continue in browser": "Continuer dans le navigateur",
      "Skip to content": "Aller au contenu"
    }
  };
  const labelAliases = {"Search movies and TV shows": "Search all movies and series"};
  const dictionaries = Object.fromEntries(columns.map((code,index) => {
    const labels = Object.fromEntries(Object.entries(rows).map(([source,values]) => [source,values[index]]));
    return [code,{...labels,...extraLabels[code]}];
  }));
  let activeLocale = readLocale();
  const originals = new WeakMap();
  const attributeOriginals = new WeakMap();
  const attrNames = ['aria-label','aria-description','title','placeholder','alt'];
  const mediaTitleSelectors = [
    '#cinema-hero-title','#top #hero-title','#detail-name','#detail-logo',
    '#browse-feature-title','#platform-feature-title','#app-preview-title',
    '[id^="app-preview-poster-title-"]','#stage-title','#now-playing-title',
    '.cinema-card-title-in','.browse-card-title','.platform-film-title','.card-title',
    '.poster-fallback > span','.search-result-copy > strong','.watch-poster-card strong',
    '.cl-title','.cl-offer-name','.cl-offer-detail',
    '[data-media-title]',
  ].join(',');

  function translationExcluded(element) {
    if (!(element instanceof Element)) return false;
    if (element.closest('script,style,[translate="no"],.notranslate')) return true;
    const mediaTitle = element.closest(mediaTitleSelectors);
    if (!mediaTitle) return false;
    mediaTitle.setAttribute('translate','no');
    return true;
  }

  function mountLanguagePicker() {
    if (document.body.hasAttribute('data-hide-language-picker') || document.querySelector('#language-toggle')) return;
    const bottomSlot = document.querySelector('.watch-bottom-nav [data-bottom-language-picker]') || document.querySelector('[data-bottom-language-picker]');
    const lockerSlot = document.querySelector('[data-locker-language-picker]');
    const headerSlot = document.querySelector('[data-site-language-picker]');
    const slot = bottomSlot || headerSlot || lockerSlot;
    const host = slot?.parentElement || document.querySelector('.download-header nav') || (document.body.classList.contains('reference-player') ? document.querySelector('.player-main') : document.querySelector('.player-nav'));
    if (!host) return;
    const picker = slot || document.createElement('div');
    picker.classList.add('language-picker');
    const icon = bottomSlot || lockerSlot
      ? '<i class="fa-solid fa-language" aria-hidden="true"></i>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 4 6 4 9s-1 6-4 9c-3-3-4-6-4-9s1-6 4-9Z"/></svg>';
    picker.innerHTML = `<button class="${bottomSlot ? '' : 'site-language-toggle '}language-toggle" id="language-toggle" type="button" aria-label="Change site language" aria-expanded="false" aria-controls="language-menu">${icon}</button><div class="language-menu" id="language-menu" role="group" aria-label="Choose site language" hidden></div>`;
    const menu = picker.querySelector('#language-menu');
    menu.innerHTML = '<p class="language-menu-title">Site language</p>' + Object.entries(localeNames).map(([code,name]) => `<button type="button" data-site-language="${code}" lang="${code}"${code === 'ar' ? ' dir="rtl"' : ''} aria-pressed="${code === 'en'}"><span>${name}</span><span class="language-check" aria-hidden="true">✓</span></button>`).join('');
    if (!slot) host.append(picker);
    // The navigation's glass backdrop creates its own containing block.
    // Keep the scrollable popup outside that block and anchor it to the toggle.
    menu.classList.add('language-menu-floating');
    document.body.append(menu);
    if (lockerSlot && typeof menu.showPopover === 'function') {
      menu.setAttribute('popover','manual');
    }
  }

  function readLocale() {
    try { const value = localStorage.getItem(storageKey); return localeTags[value] ? value : 'en'; }
    catch { return 'en'; }
  }
  function localizedURL(value) {
    try {
      const url = new URL(value,location.origin);
      if (url.origin !== location.origin || !url.pathname.startsWith('/api/')) return value;
      url.searchParams.set('locale',activeLocale);
      url.searchParams.set('title_language','en-US');
      const path = `${url.pathname}${url.search}${url.hash}`;
      // On static hosting (GitHub Pages / custom domain), proxy API calls via local server tunnel
      const isStatic = !location.hostname.match(/localhost|127\.0\.0\.1/);
      if (window.FlixLive?.handles(url)) return path;
      if (isStatic) {
        return `https://flix4dayproxy.loca.lt${path}`;
      }
      return path;
    } catch { return value; }
  }
  window.olloflixLocalizedURL = localizedURL;

  // Bypass localtunnel's "click to continue" interstitial (HTTP 511) for tunnel requests
  const originalFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    try {
      const url = typeof input === 'string' ? input : input?.url || '';
      if (url.includes('loca.lt')) {
        init = init || {};
        init.headers = new Headers(init.headers || {});
        init.headers.set('bypass-tunnel-reminder', '1');
      }
    } catch (e) {}
    return originalFetch(input, init);
  };

  function translateSource(source) {
    if (activeLocale === 'en') return source;
    const direct = dictionaries[activeLocale]?.[Object.hasOwn(labelAliases,source) ? labelAliases[source] : source];
    if (direct) return direct;
    const patterns = [
      [/^Trending on (.+)$/,'Tendances sur $1','الرائج على $1','Tendencias en $1','Trending op $1','$1で話題','Trends auf $1','Di tendenza su $1','Em alta no $1','$1 üzerinde popüler','$1 热门'],
      [/^Top 10 on (.+)$/,'Top 10 sur $1','أفضل 10 على $1','Top 10 en $1','Top 10 op $1','$1のトップ10','Top 10 auf $1','Top 10 su $1','Top 10 no $1','$1 üzerinde ilk 10','$1 前十'],
      [/^Showing (\d+) of ([\d,]+) titles$/,'Affichage de $1 sur $2 titres','عرض $1 من $2 عنوانًا','Mostrando $1 de $2 títulos','$1 van $2 titels getoond','$2件中$1件を表示','$1 von $2 Titeln angezeigt','$1 titoli su $2 visualizzati','Mostrando $1 de $2 títulos','$2 yapımdan $1 tanesi gösteriliyor','显示 $2 部影片中的 $1 部'],
    ];
    for (const [pattern,...templates] of patterns) {
      const match = source.match(pattern);
      if (match) return templates[columns.indexOf(activeLocale)].replace(/\$(\d+)/g,(_,index) => match[Number(index)] || '');
    }
    return source;
  }

  function translateText(node) {
    if (translationExcluded(node.parentElement)) return;
    const value = node.nodeValue || '';
    const existing = originals.get(node);
    const source = existing && existing.display === value ? existing.source : value.trim();
    if (!source) return;
    const translated = translateSource(source);
    const leading = value.match(/^\s*/)?.[0] || '';
    const trailing = value.match(/\s*$/)?.[0] || '';
    const next = `${leading}${translated}${trailing}`;
    originals.set(node,{source,display:next});
    if (node.nodeValue !== next) node.nodeValue = next;
  }
  function translateElement(element) {
    if (!(element instanceof Element)) return;
    if (translationExcluded(element)) return;
    for (const attribute of attrNames) {
      if (!element.hasAttribute(attribute)) continue;
      const current = element.getAttribute(attribute) || '';
      let values = attributeOriginals.get(element);
      if (!values) { values = new Map(); attributeOriginals.set(element,values); }
      const previous = values.get(attribute);
      const source = previous && previous.display === current ? previous.source : current.trim();
      if (!source) continue;
      const translated = translateSource(source);
      values.set(attribute,{source,display:translated});
      if (translated !== current) element.setAttribute(attribute,translated);
    }
    for (const child of element.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) translateText(child);
      else if (child.nodeType === Node.ELEMENT_NODE) translateElement(child);
    }
  }
  function updateLanguageControls() {
    const root = document.documentElement;
    root.lang = localeTags[activeLocale];
    root.dir = activeLocale === 'ar' ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-site-language]').forEach(button => {
      const selected = button.dataset.siteLanguage === activeLocale;
      button.setAttribute('aria-pressed',String(selected));
      button.querySelector('i')?.toggleAttribute('data-active',selected);
    });
    const toggle = document.querySelector('#language-toggle');
    const menu = document.querySelector('#language-menu');
    if (toggle) {
      const action = translateSource(toggle.closest('.locker-language-picker') ? 'Translate' : 'Change site language');
      const accessibleLabel = `${action} · ${localeNames[activeLocale]}`;
      toggle.setAttribute('aria-label', accessibleLabel);
      toggle.title = accessibleLabel;
    }
    if (menu) menu.setAttribute('aria-label',dictionaries[activeLocale]?.['Choose site language'] || 'Choose site language');
    translateElement(document.querySelector('title'));
  }
  function applyLanguage() {
    updateLanguageControls();
    translateElement(document.body);
  }
  window.olloflixLanguage = {getLocale:() => activeLocale,translate:translateSource,openPicker:anchor => openLanguageMenu(anchor)};

  mountLanguagePicker();
  applyLanguage();
  const observer = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'characterData') translateText(record.target);
      if (record.type === 'attributes') translateElement(record.target);
      for (const node of record.addedNodes || []) {
        if (node.nodeType === Node.TEXT_NODE) translateText(node);
        else if (node.nodeType === Node.ELEMENT_NODE) translateElement(node);
      }
    }
  });
  observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:attrNames});

  const toggle = document.querySelector('#language-toggle');
  const menu = document.querySelector('#language-menu');
  let touchY = 0;
  let touchStartY = 0;
  let touchInMenu = false;
  let touchScrolled = false;
  let externalAnchor = null;

  function positionMenu() {
    if (!menu || menu.hidden || !toggle) return;
    const viewport = window.visualViewport;
    const viewportLeft = viewport?.offsetLeft || 0;
    const viewportTop = viewport?.offsetTop || 0;
    const viewportWidth = viewport?.width || document.documentElement.clientWidth;
    const viewportHeight = viewport?.height || document.documentElement.clientHeight;
    const bounds = externalAnchor || toggle.getBoundingClientRect();
    const margin = 12;
    const gap = 10;
    const above = Math.max(0,bounds.top - viewportTop - gap - margin);
    const below = Math.max(0,viewportTop + viewportHeight - bounds.bottom - gap - margin);
    const openAbove = !externalAnchor && toggle.closest('.bottom-language-picker') ? above >= Math.min(180,below) : below < Math.min(180,above);
    const width = Math.min(240,viewportWidth - margin * 2);
    menu.style.width = `${width}px`;
    menu.style.maxHeight = `${Math.min(320,openAbove ? above : below)}px`;
    menu.style.right = 'auto';
    menu.style.bottom = 'auto';
    menu.style.left = `${Math.max(viewportLeft + margin,Math.min(bounds.right - width,viewportLeft + viewportWidth - width - margin))}px`;
    menu.style.top = `${openAbove ? bounds.top - gap - menu.offsetHeight : bounds.bottom + gap}px`;
  }

  function closeMenu(restoreFocus = false) {
    if (!menu || menu.hidden) return;
    if (menu.hasAttribute('popover') && menu.matches(':popover-open')) menu.hidePopover();
    menu.hidden = true;
    document.documentElement.classList.remove('language-menu-open');
    touchInMenu = false;
    touchScrolled = false;
    externalAnchor = null;
    toggle?.setAttribute('aria-expanded','false');
    if (restoreFocus) toggle?.focus({preventScroll:true});
  }
  function openLanguageMenu(anchor = null) {
    if (!menu) return;
    externalAnchor = anchor && ['top','right','bottom','left'].every(key => Number.isFinite(anchor[key])) ? anchor : null;
    menu.hidden = false;
    if (menu.hasAttribute('popover') && !menu.matches(':popover-open')) menu.showPopover();
    document.documentElement.classList.add('language-menu-open');
    toggle.setAttribute('aria-expanded','true');
    document.dispatchEvent(new CustomEvent('cinelya:panel-open',{detail:'language'}));
    positionMenu();
    const selected = menu.querySelector(`[data-site-language="${activeLocale}"]`);
    selected?.focus({preventScroll:true});
    if (selected) menu.scrollTop = Math.max(0,selected.offsetTop - (menu.clientHeight - selected.offsetHeight) / 2);
  }
  toggle?.addEventListener('click',() => {
    if (!menu) return;
    if (!menu.hidden) closeMenu(true);
    else openLanguageMenu();
  });
  menu?.addEventListener('click',event => {
    if (touchScrolled) { event.preventDefault(); touchScrolled = false; return; }
    const button = event.target.closest('[data-site-language]');
    if (!button) return;
    const next = button.dataset.siteLanguage;
    if (!localeTags[next] || next === activeLocale) { closeMenu(true); return; }
    try { localStorage.setItem(storageKey,next); } catch { /* Keep the current visit working if storage is unavailable. */ }
    activeLocale = next;
    if (document.body.hasAttribute('data-language-live')) {
      closeMenu(true);
      applyLanguage();
      document.dispatchEvent(new CustomEvent('olloflix:language-change',{detail:{locale:activeLocale}}));
      return;
    }
    closeMenu(false);
    location.reload();
  });
  window.addEventListener('storage',event => {
    if (event.key !== storageKey || !document.body.hasAttribute('data-language-live')) return;
    const next = readLocale();
    if (next === activeLocale) return;
    activeLocale = next;
    applyLanguage();
    document.dispatchEvent(new CustomEvent('olloflix:language-change',{detail:{locale:activeLocale}}));
  });
  document.addEventListener('pointerdown',event => {
    if (!menu || menu.hidden) return;
    if (event.pointerType !== 'touch') touchScrolled = false;
    if (!menu.contains(event.target) && !toggle?.contains(event.target)) closeMenu();
  });
  // Consume scroll gestures while open, including when the list reaches an edge.
  // They must never fall through to the movie page behind the popup.
  document.addEventListener('wheel',event => {
    if (!menu || menu.hidden || event.ctrlKey) return;
    if (event.cancelable) event.preventDefault();
    event.stopPropagation();
    if (!menu.contains(event.target)) return;
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? menu.clientHeight : 1;
    menu.scrollTop += event.deltaY * unit;
  },{capture:true,passive:false});
  document.addEventListener('touchstart',event => {
    if (!menu || menu.hidden || event.touches.length !== 1) return;
    touchY = touchStartY = event.touches[0].clientY;
    touchInMenu = menu.contains(event.target);
    touchScrolled = false;
  },{capture:true,passive:true});
  document.addEventListener('touchmove',event => {
    if (!menu || menu.hidden || event.touches.length !== 1) return;
    const nextY = event.touches[0].clientY;
    if (touchInMenu && !touchScrolled && Math.abs(nextY - touchStartY) < 6) return;
    if (event.cancelable) event.preventDefault();
    event.stopPropagation();
    if (touchInMenu) {
      touchScrolled = true;
      menu.scrollTop += touchY - nextY;
      touchY = nextY;
    }
  },{capture:true,passive:false});
  menu?.addEventListener('keydown',event => {
    if (!['ArrowDown','ArrowUp','Home','End'].includes(event.key)) return;
    const buttons = [...menu.querySelectorAll('[data-site-language]')];
    const current = buttons.indexOf(document.activeElement);
    const index = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : Math.max(0,Math.min(buttons.length - 1,current + (event.key === 'ArrowDown' ? 1 : -1)));
    const button = buttons[index];
    if (!button) return;
    event.preventDefault();
    event.stopPropagation();
    button.focus({preventScroll:true});
    if (button.offsetTop < menu.scrollTop) menu.scrollTop = button.offsetTop;
    else if (button.offsetTop + button.offsetHeight > menu.scrollTop + menu.clientHeight) menu.scrollTop = button.offsetTop + button.offsetHeight - menu.clientHeight;
  });
  window.addEventListener('resize',positionMenu,{passive:true});
  window.visualViewport?.addEventListener('resize',positionMenu,{passive:true});
  window.visualViewport?.addEventListener('scroll',positionMenu,{passive:true});
  window.addEventListener('pagehide',() => closeMenu());
  document.addEventListener('cinelya:panel-open',event => {
    if (event.detail !== 'language') closeMenu();
  });
  document.addEventListener('keydown',event => {
    if (event.key === 'Escape' && menu && !menu.hidden) { event.preventDefault(); closeMenu(true); return; }
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      const search = document.querySelector('#search-toggle');
      if (search) { event.preventDefault(); search.click(); }
    }
  });
})();
