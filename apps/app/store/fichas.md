# Fichas de las tiendas

Borradores para revisar. Las traducciones son propias y conviene que las lea alguien nativo.

## Datos comunes

| | |
|---|---|
| Nombre en las tiendas | Maratón de la Muzza (19 caracteres; límite 30) |
| Nombre bajo el ícono | Maratón Muzza |
| Identificador propuesto | `fit.aiq.maratonmuzza` (no se puede cambiar una vez creada la app en las tiendas) |
| Idioma principal | Español |
| Precio | Gratis, sin compras |
| Categoría | App Store: Comida y bebida (secundaria: Viajes) · Google Play: Comida y bebida |
| Contacto | fedeandino@ai-q.fit |
| Sitio | https://maratonmuzza.ai-q.fit |
| Política de privacidad | https://maratonmuzza.ai-q.fit/apps/web/privacy.html |
| Ícono | `icono-512.png` (Play) · App Store lo toma de la app |
| Gráfico destacado (Play) | `grafico-destacado.jpg` |
| Capturas | `screenshots/`: iphone 1320×2868, ipad 2064×2752, play 1080×1920, en es y en |

## Declaraciones propuestas (las confirma Fede)

Esta app sí recoge datos: quien se anota en la lista envía su nombre y su mail.

**App Store, privacidad**
- Datos recogidos: *Nombre* y *Dirección de correo*. Vinculados a la persona: sí. Usados para rastrear: no.
- Para qué: *Funcionalidad de la app* y *Publicidad o marketing del desarrollador* (avisar de la maratón). Lo mismo dice `PrivacyInfo.xcprivacy`: si se cambia una, cambiar la otra.
- Ubicación: no se declara, porque se usa solo en el dispositivo y no se envía.

**Google Play, seguridad de los datos**
- Recoge datos: sí. *Nombre* y *Dirección de correo*, opcionales, no se comparten (n8n y Google los procesan por cuenta nuestra). Para qué: funciones de la app y comunicaciones del desarrollador.
- Cifrados en tránsito: sí. Se puede pedir el borrado: sí, por mail.
- Ubicación: no recogida (se procesa solo en el dispositivo).
- Permiso de ubicación: solo en primer plano, a pedido, una vez. En Android 17 la exacta sale del botón del sistema (`onlyForLocationButton`).

**Otras**
- Edad: sin violencia, apuestas ni contenido de usuarios. Hay enlaces a la web, WhatsApp y Google Maps. Las fichas de las pizzerías se pueden revisar por si mencionan alcohol.
- Anuncios: no. Cuentas: no. Cifrado: solo HTTPS (`ITSAppUsesNonExemptEncryption` = false).
- Para quien revisa: no hace falta cuenta. "Cerca mío" muestra pizzerías solo estando cerca de la avenida Corrientes, Buenos Aires (por ejemplo -34.6037, -58.3816).

**Nota para la revisión (en inglés)**

> No account is needed. All features work offline except the optional marathon sign-up and external links. "Near me" (target button) lists pizzerias within 1 km, so outside Buenos Aires it shows an empty result. To test it, simulate the location -34.6037, -58.3816. The location is processed on the device only.

## Español (Play: es-419 · App Store: Spanish (Mexico), y Spain si hace falta)

**Subtítulo (App Store, 30):** Las pizzerías de Corrientes

**Descripción breve (Play, 80):** Caminá la avenida Corrientes en 3D y armá tu maratón por sus pizzerías clásicas.

**Texto promocional (App Store, 170):** Diecinueve pizzerías clásicas, 8,5 kilómetros de avenida y tu propio recorrido. Armalo, mirá cuánto se camina y salí a comer.

**Palabras clave (App Store, 100):** `pizza,pizzería,Buenos Aires,Corrientes,mapa,caminata,tango,muzzarella,fainá,turismo,porteño,ruta`

**Descripción:**

¿Cuántas porciones entran en la avenida Corrientes?

Maratón de la Muzza es un mapa en 3D de la avenida, del Bajo a Chacarita, que se recorre caminando con tu propio personaje. En el camino están sus pizzerías clásicas y las que quedan a pocas cuadras.

QUÉ PODÉS HACER
• Recorrer Corrientes cuadra por cuadra: 8,5 km de una punta a la otra.
• Conocer 19 pizzerías: desde qué año están, qué se come y a cuántos kilómetros te quedan del Bajo y de Chacarita.
• Armar tu maratón: elegí de dónde salís y dónde parás, y mirá cuánto se camina en total.
• Ver cuáles tenés a 1 km caminando desde donde estás.
• Marcar en cuáles ya comiste.
• Crear a quien camina: cara, pelo, ropa, sombrero y una porción en la mano.
• Guardar tu recorrido y compartirlo como enlace, imagen o archivo GPX.
• Escuchar tango mientras caminás, de día o de noche.
• Anotarte, si querés, en la lista para una maratón de verdad.

Funciona sin conexión y está en español, inglés, portugués, francés, griego e hindi. Es gratis, sin publicidad y sin cuentas.

Las distancias son aproximadas. Antes de ir, confirmá el horario con cada pizzería. Las pizzerías no patrocinan esta app ni tienen relación con ella.

## English

**Subtítulo (App Store, 30):** Pizzerias of Buenos Aires

**Descripción breve (Play, 80):** Walk Corrientes Avenue in 3D and plan a marathon through its classic pizzerias.

**Texto promocional (App Store, 170):** Nineteen classic pizzerias, 8.5 kilometres of avenue and a route of your own. Plan it, see how far you will walk, and go eat.

**Palabras clave (App Store, 100):** `pizza,Buenos Aires,Argentina,Corrientes,map,walk,tango,food,travel,route,pizzeria,mozzarella`

**Descripción:**

How many slices fit on Corrientes Avenue?

Maratón de la Muzza is a 3D map of the most famous avenue in Buenos Aires, from the Bajo to Chacarita, that you explore on foot with a character of your own. Along the way are its classic pizzerias, and the ones a few blocks away.

WHAT YOU CAN DO
• Walk Corrientes block by block: 8.5 km from end to end.
• Get to know 19 pizzerias: how long they have been there, what to eat and how far they are from each end.
• Plan your marathon: choose where you start and where you stop, and see how far you will walk.
• See which ones are within a 1 km walk of you.
• Mark the ones where you have eaten.
• Create your walker: face, hair, clothes, hat and a slice in hand.
• Save your route and share it as a link, an image or a GPX file.
• Listen to tango as you walk, by day or by night.
• Sign up, if you like, to hear about a real marathon.

It works offline, in Spanish, English, Portuguese, French, Greek and Hindi. It is free, with no ads and no accounts.

Distances are approximate. Check opening hours with each pizzeria before you go. The pizzerias do not sponsor this app and are not affiliated with it.

## Português (Brasil)

**Subtítulo (App Store, 30):** As pizzarias de Buenos Aires

**Descripción breve (Play, 80):** Caminhe pela avenida Corrientes em 3D e monte sua maratona de pizzarias.

**Texto promocional (App Store, 170):** Dezenove pizzarias clássicas, 8,5 quilômetros de avenida e um percurso só seu. Monte, veja quanto vai caminhar e saia para comer.

**Palabras clave (App Store, 100):** `pizza,pizzaria,Buenos Aires,Argentina,Corrientes,mapa,caminhada,tango,viagem,comida,roteiro`

**Descripción:**

Quantas fatias cabem na avenida Corrientes?

Maratón de la Muzza é um mapa em 3D da avenida mais famosa de Buenos Aires, do Bajo a Chacarita, que você percorre a pé com seu próprio personagem. No caminho estão suas pizzarias clássicas e as que ficam a poucas quadras.

O QUE VOCÊ PODE FAZER
• Percorrer a Corrientes quadra por quadra: 8,5 km de ponta a ponta.
• Conhecer 19 pizzarias: desde quando existem, o que comer e a que distância ficam de cada ponta.
• Montar sua maratona: escolha de onde sai e onde para, e veja quanto vai caminhar.
• Ver quais ficam a 1 km a pé de onde você está.
• Marcar onde você já comeu.
• Criar quem caminha: rosto, cabelo, roupa, chapéu e uma fatia na mão.
• Salvar seu percurso e compartilhar como link, imagem ou arquivo GPX.
• Ouvir tango enquanto caminha, de dia ou de noite.
• Inscrever-se, se quiser, para saber de uma maratona de verdade.

Funciona sem conexão, em espanhol, inglês, português, francês, grego e hindi. É grátis, sem anúncios e sem contas.

As distâncias são aproximadas. Antes de ir, confirme o horário com cada pizzaria. As pizzarias não patrocinam este app nem têm relação com ele.

## Français

**Subtítulo (App Store, 30):** Les pizzerias de Buenos Aires

**Descripción breve (Play, 80):** Parcourez l’avenue Corrientes en 3D et préparez votre marathon des pizzerias.

**Texto promocional (App Store, 170):** Dix-neuf pizzerias classiques, 8,5 kilomètres d’avenue et votre propre parcours. Préparez-le, voyez la distance, et à table.

**Palabras clave (App Store, 100):** `pizza,pizzeria,Buenos Aires,Argentine,Corrientes,carte,marche,tango,voyage,cuisine,parcours`

**Descripción:**

Combien de parts tiennent sur l’avenue Corrientes ?

Maratón de la Muzza est une carte en 3D de l’avenue la plus célèbre de Buenos Aires, du Bajo à Chacarita, à parcourir à pied avec votre propre personnage. En chemin, ses pizzerias classiques et celles situées à quelques rues.

CE QUE VOUS POUVEZ FAIRE
• Parcourir Corrientes rue après rue : 8,5 km d’un bout à l’autre.
• Découvrir 19 pizzerias : leur ancienneté, ce qu’on y mange et leur distance de chaque extrémité.
• Préparer votre marathon : choisissez le départ et les arrêts, et voyez la distance à marcher.
• Voir celles qui sont à 1 km à pied de vous.
• Marquer celles où vous avez déjà mangé.
• Créer qui marche : visage, cheveux, vêtements, chapeau et une part à la main.
• Enregistrer votre parcours et le partager par lien, image ou fichier GPX.
• Écouter du tango en marchant, de jour comme de nuit.
• Vous inscrire, si vous le souhaitez, pour être au courant d’un vrai marathon.

L’appli fonctionne hors connexion, en espagnol, anglais, portugais, français, grec et hindi. Elle est gratuite, sans publicité et sans compte.

Les distances sont approximatives. Vérifiez les horaires auprès de chaque pizzeria. Les pizzerias ne parrainent pas cette appli et n’ont aucun lien avec elle.

## Ελληνικά

**Subtítulo (App Store, 30):** Πιτσαρίες του Μπουένος Άιρες

**Descripción breve (Play, 80):** Περπάτα τη λεωφόρο Corrientes σε 3D και φτιάξε τον μαραθώνιο της πίτσας.

**Texto promocional (App Store, 170):** Δεκαεννέα κλασικές πιτσαρίες, 8,5 χιλιόμετρα λεωφόρου και η δική σου διαδρομή. Φτιάξ’ την, δες πόσο θα περπατήσεις και πάμε για φαγητό.

**Palabras clave (App Store, 100):** `πίτσα,πιτσαρία,Μπουένος Άιρες,Αργεντινή,Corrientes,χάρτης,περπάτημα,τανγκό,ταξίδι,φαγητό`

**Descripción:**

Πόσα κομμάτια χωράνε στη λεωφόρο Corrientes;

Το Maratón de la Muzza είναι ένας τρισδιάστατος χάρτης της πιο διάσημης λεωφόρου του Μπουένος Άιρες, από το Bajo ως την Chacarita, που τον περπατάς με τη δική σου μορφή. Στον δρόμο είναι οι κλασικές πιτσαρίες της και όσες βρίσκονται λίγα τετράγωνα πιο πέρα.

ΤΙ ΜΠΟΡΕΙΣ ΝΑ ΚΑΝΕΙΣ
• Να περπατήσεις την Corrientes τετράγωνο-τετράγωνο: 8,5 χλμ. από άκρη σε άκρη.
• Να γνωρίσεις 19 πιτσαρίες: από πότε υπάρχουν, τι τρώμε εκεί και πόσο απέχουν από κάθε άκρη.
• Να φτιάξεις τον μαραθώνιό σου: διάλεξε αφετηρία και στάσεις και δες πόσο θα περπατήσεις.
• Να δεις ποιες είναι έως 1 χλμ. με τα πόδια από εσένα.
• Να σημειώσεις πού έχεις ήδη φάει.
• Να φτιάξεις τη μορφή που περπατά: πρόσωπο, μαλλιά, ρούχα, καπέλο και ένα κομμάτι στο χέρι.
• Να αποθηκεύσεις τη διαδρομή και να τη μοιραστείς ως σύνδεσμο, εικόνα ή αρχείο GPX.
• Να ακούς τανγκό όσο περπατάς, μέρα ή νύχτα.
• Να γραφτείς, αν θέλεις, για να μάθεις για έναν αληθινό μαραθώνιο.

Λειτουργεί χωρίς σύνδεση, στα ισπανικά, αγγλικά, πορτογαλικά, γαλλικά, ελληνικά και χίντι. Είναι δωρεάν, χωρίς διαφημίσεις και χωρίς λογαριασμούς.

Οι αποστάσεις είναι κατά προσέγγιση. Πριν πας, επιβεβαίωσε το ωράριο με κάθε πιτσαρία. Οι πιτσαρίες δεν είναι χορηγοί της εφαρμογής ούτε συνδέονται με αυτήν.

## हिन्दी

**Subtítulo (App Store, 30):** ब्यूनस आयर्स की पिज़्ज़ेरिया

**Descripción breve (Play, 80):** कोरिएंतेस एवेन्यू पर 3D में चलें और उसकी पुरानी पिज़्ज़ेरिया की मैराथन बनाएँ।

**Texto promocional (App Store, 170):** उन्नीस मशहूर पिज़्ज़ेरिया, 8.5 किलोमीटर का एवेन्यू और आपका अपना रास्ता। रास्ता बनाएँ, दूरी देखें और खाने निकलें।

**Palabras clave (App Store, 100):** `पिज़्ज़ा,ब्यूनस आयर्स,अर्जेंटीना,नक्शा,पैदल,टैंगो,यात्रा,खाना,pizza,Corrientes`

**Descripción:**

कोरिएंतेस एवेन्यू पर कितनी स्लाइस समा सकती हैं?

Maratón de la Muzza ब्यूनस आयर्स के सबसे मशहूर एवेन्यू का 3D नक्शा है, बाखो से चाकारीता तक, जिस पर आप अपने पात्र के साथ पैदल चलते हैं। रास्ते में इसकी पुरानी मशहूर पिज़्ज़ेरिया हैं, और वे भी जो कुछ ही गलियाँ दूर हैं।

आप क्या कर सकते हैं
• कोरिएंतेस पर एक-एक गली चलें: एक सिरे से दूसरे तक 8.5 कि॰मी॰।
• 19 पिज़्ज़ेरिया जानें: कब से हैं, क्या खाएँ और हर सिरे से कितनी दूर हैं।
• अपनी मैराथन बनाएँ: शुरुआत और पड़ाव चुनें और कुल दूरी देखें।
• देखें कि आपसे 1 कि॰मी॰ पैदल दूरी में कौन सी हैं।
• जहाँ खा चुके हैं, वहाँ निशान लगाएँ।
• अपना पात्र बनाएँ: चेहरा, बाल, कपड़े, टोपी और हाथ में एक स्लाइस।
• रास्ता सहेजें और लिंक, चित्र या GPX फ़ाइल के रूप में साझा करें।
• चलते हुए टैंगो सुनें, दिन में या रात में।
• चाहें तो असली मैराथन की ख़बर पाने के लिए नाम लिखाएँ।

यह बिना इंटरनेट के चलता है, स्पेनिश, अंग्रेज़ी, पुर्तगाली, फ़्रेंच, ग्रीक और हिन्दी में। मुफ़्त है, बिना विज्ञापन और बिना खाते के।

दूरियाँ अनुमानित हैं। जाने से पहले हर पिज़्ज़ेरिया से समय पूछ लें। पिज़्ज़ेरिया इस ऐप की प्रायोजक नहीं हैं और न ही इससे जुड़ी हैं।
