# Architecture

The React client in src renders calendar views, handles review and prepares calendar exports. Express routes in server/routes validate requests. server/database.js initializes SQLite and fictional household settings. Household examples are also referenced in server/events, server/ai and the client. Update these together and rerun tests when changing household composition.

The extraction adapter in server/ai turns submitted material into suggestions. The events layer normalizes participants and checks duplicate candidates. Tests use simulated responses. The optional credit component lives in packages/credit-chip.

The Android launcher delegates navigation, TLS validation, file selection and downloads to the browser. It has no microphone service, JavaScript bridge or embedded server credentials.
