const { createApp } = require('./app');

// Por defecto escucha SOLO en localhost. En contenedor se usa HOST=0.0.0.0
// y el puerto se publica como 127.0.0.1:3000:3000 (ver docker-compose.yml).
const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number(process.env.PORT || 3000);

createApp().listen(PORT, HOST, () => {
  console.log(`CrediNube API escuchando en http://${HOST}:${PORT}`);
});
