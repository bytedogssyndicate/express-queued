/**
 * Ejemplo de uso del sistema de colas con Express
 * Archivo de ejemplo: express-example.js
 */

const express = require('express');
const ExpressQueueIntegration = require('./express-integration');

// Crear una aplicación Express
const app = express();
const port = 3032;

// Middleware para parsear JSON en el body
app.use(express.json());

// Crear instancia de la integración de colas para Express
const expressQueue = new ExpressQueueIntegration();

// Configurar una cola para procesamiento de imágenes
expressQueue.createQueue('imagenes', {
  concurrency: 3,
  retryAttempts: 2,
  retryDelay: 1000
});

// Configurar una cola para envío de correos
expressQueue.createQueue('correos', {
  concurrency: 2,
  retryAttempts: 3,
  retryDelay: 2000
});

// Ejemplo de tarea para procesamiento de imágenes
function procesarImagen(datos, taskObj) {
  return new Promise(async (resolve, reject) => {
    console.log(`[IMAGEN] Procesando imagen: ${datos.nombreArchivo}`);

    try {
      // Importar fs para escribir archivos
      const fs = require('fs');
      const path = require('path');

      // Crear un contenido simple para la imagen (texto)
      const imagePath = path.join(__dirname, datos.nombreArchivo);
      const content = `Archivo de imagen: ${datos.nombreArchivo}\nTamaño: ${datos.tamano}\nFecha de procesamiento: ${new Date().toISOString()}\n\nEste archivo fue generado por el sistema de colas de Express.`;

      // Escribir el contenido en el archivo
      fs.writeFileSync(imagePath, content);

      console.log(`[IMAGEN] Imagen procesada exitosamente: ${datos.nombreArchivo} (${datos.tamano})`);
      resolve(`Imagen ${datos.nombreArchivo} procesada con éxito y guardada en ${imagePath}`);
    } catch (error) {
      console.error(`[IMAGEN] Falló el procesamiento de: ${datos.nombreArchivo}`, error);
      reject(new Error(`Error procesando imagen: ${datos.nombreArchivo} - ${error.message}`));
    }
  });
}

// Ejemplo de tarea para envío de correos
function enviarCorreo(datos, taskObj) {
  return new Promise((resolve, reject) => {
    console.log(`[CORREO] Enviando correo a: ${datos.destinatario}`);

    // Simular un proceso de envío de correo
    setTimeout(() => {
      if (Math.random() < 0.15) { // 15% de probabilidad de fallo
        console.error(`[CORREO] Falló el envío a: ${datos.destinatario}`);
        reject(new Error(`Error enviando correo a: ${datos.destinatario}`));
      } else {
        console.log(`[CORREO] Correo enviado exitosamente a: ${datos.destinatario}`);
        resolve(`Correo enviado a ${datos.destinatario} con éxito`);
      }
    }, 1500);
  });
}

// Middleware para inyectar el sistema de colas en las solicitudes
app.use(expressQueue.queueMiddleware());

// Ruta para agregar una tarea de procesamiento de imagen
app.post('/procesar-imagen', (req, res) => {
  const { nombreArchivo, tamano } = req.body;

  const taskId = req.addTask('imagenes', procesarImagen, {
    nombreArchivo,
    tamano
  });

  res.json({ 
    message: 'Tarea de procesamiento de imagen agregada a la cola',
    taskId 
  });
});

// Ruta para agregar una tarea de envío de correo
app.post('/enviar-correo', (req, res) => {
  const { destinatario, asunto, contenido } = req.body;

  const taskId = req.addTask('correos', enviarCorreo, {
    destinatario,
    asunto,
    contenido
  });

  res.json({ 
    message: 'Tarea de envío de correo agregada a la cola',
    taskId 
  });
});

// Ruta para obtener el estado del sistema de colas
app.get('/estado-colas', (req, res) => {
  const status = req.getQueueStatus();
  res.json(status);
});

// Ruta para iniciar el sistema de colas
app.get('/iniciar-colas', (req, res) => {
  req.queueSystem.start();
  res.json({ message: 'Sistema de colas iniciado' });
});

// Ruta para detener el sistema de colas
app.get('/detener-colas', (req, res) => {
  req.queueSystem.stop();
  res.json({ message: 'Sistema de colas detenido' });
});

// Iniciar el servidor
app.listen(port, () => {
  console.log(`Servidor Express escuchando en http://localhost:${port}`);
  console.log('Sistema de colas para Express inicializado');
  console.log('Endpoints disponibles:');
  console.log('- POST /procesar-imagen');
  console.log('- POST /enviar-correo');
  console.log('- GET /estado-colas');
  console.log('- GET /iniciar-colas');
  console.log('- GET /detener-colas');
});

// Iniciar el sistema de colas
expressQueue.start();
console.log('Sistema de colas iniciado');