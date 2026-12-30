# Tombola di Capodanno

Tombola a più giocatori senza account e senza server proprio: il computer del
presentatore fa da centrale e i telefoni si collegano a lui con un codice di
6 lettere o un QR. Non serve la stessa rete Wi-Fi: basta che ogni dispositivo
sia collegato a internet.

## Come si gioca

1. Apri `index.html` (o la pagina pubblicata) sul computer collegato alla TV e
   tocca **Crea una partita**. Tieni la pagina aperta per tutta la partita.
2. I giocatori inquadrano il QR o aprono il link dal telefono, scrivono il
   proprio nome e il codice. Le cartelle le assegna il presentatore, a caso:
   riaprendo la pagina prima dell'inizio se ne ricevono di nuove, dalla prima
   estrazione restano quelle. Si possono aggiungere o togliere (fino a 6) solo
   prima della prima estrazione. Chi arriva a partita iniziata aspetta sulla
   pagina ed entra da solo quando il presentatore azzera i numeri.
3. Il presentatore estrae i numeri (pulsante o barra spaziatrice). Sui telefoni
   i numeri usciti lampeggiano: il giocatore li copre toccandoli.
4. Chi fa ambo, terno, quaterna, cinquina o tombola riceve in automatico una
   sfida sempre più difficile, mostrata su tutti gli schermi con il tempo che
   scorre ovunque. Che la superi o no, il premio è andato e si passa al
   successivo: l'esito decide solo la penitenza. Penitenze a scelta: sorsi, pegni o nessuna.

5. Se più giocatori hanno lo stesso premio, dopo il primo che lo copre gli altri
   hanno 8 secondi per coprirlo: poi si va allo spareggio, una domanda uguale per
   tutti, e il premio va a chi risponde giusto per primo.
6. Il presentatore può cambiare una sfida che non va bene e, dalle impostazioni,
   spegnere suoni, voce e tipi di sfida. La classifica somma premi e sfide
   superate di tutte le partite giocate con lo stesso codice.

## Tombola normale

Dalle **Impostazioni** del presentatore, «Tipo di tombola: normale» toglie sfide,
penitenze e alcol. Chi fa il premio viene segnato e annunciato su tutti gli
schermi, poi si passa da soli a quello dopo: ambo, terno, quaterna, cinquina,
tombola. Se più giocatori lo fanno insieme, il premio risulta diviso tra loro.
I premi veri li mette chi organizza. La scelta resta per le partite dopo.

## Note tecniche

- Un solo file, nessuna build: HTML, CSS e JavaScript in `index.html`.
  Dipendenze da CDN: Paho MQTT (collegamento), QRCode.js (QR), Google Fonts.
- Lo stato della partita e le cartelle assegnate vivono nel `localStorage` del
  presentatore: ricaricando la sua pagina la partita riprende da dove era.
  Se il presentatore chiude la pagina, i telefoni restano in attesa.
- Le vincite sono verificate dal presentatore sulle cartelle che ha assegnato
  lui, non su quelle dichiarate dal telefono. La risposta di una sfida viene
  inviata ai telefoni solo quando il presentatore la mostra; lui può vederla
  prima con "Sbircia". Nei mimi, che cosa mimare arriva solo al telefono di chi
  gioca.
- I messaggi passano da tre relè MQTT pubblici (HiveMQ, EMQX, shiftr.io), tutti
  insieme: basta che ne funzioni uno. Sono servizi gratuiti di prova, senza
  garanzie di continuità.
- I messaggi sono cifrati (AES-GCM) con una chiave ricavata dal codice partita, e
  il codice non compare nei nomi dei canali: chi gestisce o ascolta i relè non
  legge nomi e numeri. Sei lettere restano poche contro chi volesse provarle
  tutte: va bene per un gioco, non per dati riservati. Sui relè non resta nulla.
- Una partita può avere un solo tabellone aperto: una seconda scheda o un altro
  dispositivo con lo stesso codice viene fermato.
- Il codice partita non è una password: chi lo conosce può entrare. È pensato
  per una serata tra amici, non per partite pubbliche.

## Test

```sh
node --test tests/tombola.test.mjs
```
