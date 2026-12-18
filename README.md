# Tombola di Capodanno

Tombola a più giocatori senza account e senza server proprio: il computer del
presentatore fa da centrale e i telefoni si collegano a lui (WebRTC tramite
PeerJS) con un codice di 6 lettere o un QR. Se presentatore e telefoni sono su
reti diverse e il collegamento diretto fallisce, il traffico passa da un relè
TURN pubblico (OpenRelay), quindi funziona anche tra Wi-Fi di casa, dati mobili
e altre case.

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
  Dipendenze da CDN: PeerJS (collegamento, con relè TURN pubblico OpenRelay per reti diverse), QRCode.js (QR), Google Fonts.
- Lo stato della partita e le cartelle assegnate vivono nel `localStorage` del
  presentatore: ricaricando la sua pagina la partita riprende da dove era.
  Se il presentatore chiude la pagina, i telefoni restano in attesa.
- Le vincite sono verificate dal presentatore sulle cartelle che ha assegnato
  lui, non su quelle dichiarate dal telefono. La risposta di una sfida viene
  inviata ai telefoni solo quando il presentatore la mostra.
- Il codice partita non è una password: chi lo conosce può entrare. È pensato
  per una serata tra amici, non per partite pubbliche.

## Test

```sh
node --test tests/tombola.test.mjs
```
