# Tombola di Capodanno

Tombola a più giocatori senza account e senza server proprio: il computer del
presentatore fa da centrale e i telefoni gli parlano tramite un broker MQTT
pubblico su WebSocket sicuro, quindi funziona anche su reti diverse (Wi-Fi di
casa, dati mobili, altre case), con un codice di 6 lettere o un QR.

## Come si gioca

1. Apri `index.html` (o la pagina pubblicata) sul computer collegato alla TV e
   tocca **Crea una partita**. Tieni la pagina aperta per tutta la partita.
2. I giocatori inquadrano il QR o aprono il link dal telefono, scrivono il
   proprio nome e il codice. Le cartelle le assegna il presentatore e restano
   le stesse anche ricaricando la pagina; si possono aggiungere o togliere
   (fino a 6) solo prima della prima estrazione.
3. Il presentatore estrae i numeri (pulsante o barra spaziatrice). Sui telefoni
   i numeri usciti lampeggiano: il giocatore li copre toccandoli.
4. Chi fa ambo, terno, quaterna, cinquina o tombola riceve in automatico una
   sfida sempre più difficile, mostrata su tutti gli schermi con il tempo che
   scorre ovunque. Se la supera vince il premio, altrimenti il premio resta in
   palio e tocca al prossimo. Penitenze a scelta: sorsi, pegni o nessuna.

## Note tecniche

- Un solo file, nessuna build: HTML, CSS e JavaScript in `index.html`.
  Dipendenze da CDN: MQTT.js (collegamento tramite broker pubblico EMQX/HiveMQ), QRCode.js (QR), Google Fonts.
- Lo stato della partita e le cartelle assegnate vivono nel `localStorage` del
  presentatore: ricaricando la sua pagina la partita riprende da dove era.
  Se il presentatore chiude la pagina, i telefoni restano in attesa.
- Le vincite sono verificate dal presentatore sulle cartelle che ha assegnato
  lui, non su quelle dichiarate dal telefono. La risposta di una sfida viene
  inviata ai telefoni solo quando il presentatore la mostra.
- Il codice partita non è una password: chi lo conosce può entrare, e i messaggi
  passano da un broker pubblico. È pensato per una serata tra amici, non per
  partite pubbliche, e non vanno scritti dati sensibili nei nomi.

## Test

```sh
node --test tests/tombola.test.mjs
```
