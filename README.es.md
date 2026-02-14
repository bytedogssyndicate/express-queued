# Express-Queued

Express-Queued es un sistema de colas independiente para Express.js que permite la ejecución asíncrona de tareas en múltiples colas concurrentes. Este sistema es ideal para operaciones que consumen tiempo como procesamiento de imágenes, envío de correos electrónicos, procesamiento de pagos, y otras operaciones que no deben bloquear la respuesta inmediata a las solicitudes del usuario.

## Características

- **Soporte para N colas**: Puedes crear tantas colas como necesites, cada una con su propia configuración.
- **Concurrencia configurable**: Controla cuántas tareas se ejecutan simultáneamente por cola.
- **Hooks personalizados**: Personaliza la lógica de procesamiento y fallback para cada cola usando el sistema de hooks de [express-hooked](https://www.npmjs.com/package/express-hooked).
- **Sistema de reintentos**: Manejo automático de fallos con reintentos configurables.
- **Gestión de prioridades**: Asigna prioridades a las tareas para determinar su orden de ejecución.
- **Sistema de fallback**: Manejo de tareas que fallan definitivamente.
- **Totalmente asíncrono**: No bloquea el hilo principal de ejecución.
- **Integración con Express**: Middleware para inyectar el sistema de colas en las solicitudes de Express.

## Instalación

```bash
npm install express-queued express-hooked
```

## Uso Básico

### 1. Importar e inicializar

```javascript
const express = require('express');
const ExpressQueueIntegration = require('express-queued');

const app = express();
const expressQueue = new ExpressQueueIntegration();
```

### 2. Crear una cola

```javascript
// Crear una cola con configuración por defecto
expressQueue.createQueue('procesamiento-general', {
  concurrency: 2,      // Máximo 2 tareas ejecutándose simultáneamente
  retryAttempts: 3,    // Reintentar hasta 3 veces si falla
  retryDelay: 1000     // Esperar 1 segundo entre reintentos
});
```

### 3. Definir una tarea

```javascript
// Función que representa una tarea
function procesarImagen(datos, taskObj) {
  return new Promise((resolve, reject) => {
    // Simular procesamiento
    setTimeout(() => {
      console.log(`Procesando imagen:`, datos);
      resolve('Procesamiento de imagen completado');
    }, 2000);
  });
}
```

### 4. Agregar tareas a la cola

```javascript
// Agregar una tarea a la cola
const taskId = expressQueue.addTask(
  'procesamiento-general',  // Nombre de la cola
  procesarImagen,           // Función de la tarea
  { id: 1, nombre: 'imagen1.jpg' }, // Datos para la tarea
  0                        // Prioridad (0 es la más alta)
);
```

### 5. Iniciar el sistema de colas

```javascript
// Iniciar la ejecución de tareas
expressQueue.start();
```

## Uso con Express

### 1. Agregar el middleware

```javascript
// Middleware para inyectar el sistema de colas en las solicitudes
app.use(expressQueue.queueMiddleware());
```

### 2. Usar el sistema de colas en las rutas

```javascript
// Ruta para agregar una tarea
app.post('/procesar-imagen', (req, res) => {
  const { nombre, tamaño } = req.body;

  const taskId = req.addTask('procesamiento-general', procesarImagen, {
    nombre,
    tamaño
  });

  res.json({ 
    message: 'Tarea de procesamiento de imagen agregada a la cola',
    taskId 
  });
});

// Ruta para obtener el estado del sistema de colas
app.get('/estado-colas', (req, res) => {
  const status = req.getQueueStatus();
  res.json(status);
});
```

## Hooks Personalizados

El sistema de colas se integra con el sistema de hooks de [express-hooked](https://www.npmjs.com/package/express-hooked), lo que permite personalizar el comportamiento del sistema a través de puntos de extensión.

### Hooks Disponibles

- `queue_execute_task`: Se ejecuta antes de procesar una tarea. Permite modificar la lógica de la tarea.
- `queue_task_completed`: Se ejecuta cuando una tarea se completa exitosamente.
- `queue_task_failed`: Se ejecuta cuando una tarea falla.
- `queue_task_retry`: Se ejecuta cuando una tarea se reintenta.
- `queue_task_fallback`: Se ejecuta cuando una tarea falla definitivamente después de todos los reintentos.
- `queue_task_added`: Se ejecuta cuando se agrega una tarea a la cola.
- `queue_system_started`: Se ejecuta cuando se inicia el sistema de colas.
- `queue_system_stopped`: Se ejecuta cuando se detiene el sistema de colas.

### Ejemplo de hook personalizado

```javascript
const { HookSystem } = require('express-hooked');

// Crear un sistema de hooks específico para una cola
const imagenHooks = new HookSystem();

// Hook para personalizar la lógica de procesamiento
imagenHooks.addAction('queue_execute_task', (task, queueName, taskObj) => {
  console.log(`Preparando para procesar imagen: ${taskObj.id}`);

  // Envolver la tarea original con lógica adicional
  const wrappedTask = async (datos, taskObj) => {
    console.log(`Iniciando procesamiento de imagen: ${taskObj.id}`);
    try {
      const result = await task(datos, taskObj);
      console.log(`Imagen procesada exitosamente: ${taskObj.id}`);
      return result;
    } catch (error) {
      console.log(`Error procesando imagen: ${taskObj.id} - ${error.message}`);
      throw error;
    }
  };

  return wrappedTask;
});

// Crear la cola con hooks personalizados
expressQueue.createQueue('imagenes', {
  concurrency: 3,
  retryAttempts: 2,
  retryDelay: 1000
}, imagenHooks);
```

## Manejo de Errores y Reintentos

El sistema de colas incluye un mecanismo robusto para manejar errores:

### Configuración de reintentos

```javascript
expressQueue.createQueue('procesamiento-confiable', {
  retryAttempts: 5,    // Número máximo de reintentos
  retryDelay: 2000     // Milisegundos de espera entre reintentos
});
```

### Lógica de fallback

Cuando una tarea falla después de todos los reintentos, se ejecuta la lógica de fallback:

```javascript
const hooks = new HookSystem();

hooks.addAction('queue_task_fallback', (queueName, task, error) => {
  // Aquí puedes implementar lógica personalizada para manejar tareas fallidas
  console.log(`Tarea fallida definitivamente:`, task.id);
  console.log(`Error:`, error.message);

  // Por ejemplo, guardar en una base de datos para procesamiento manual
  // o enviar una alerta al equipo de soporte
});
```

## Uso Avanzado

### Múltiples colas con diferentes configuraciones

```javascript
// Cola de procesamiento de imágenes
expressQueue.createQueue('procesamiento-imagenes', {
  concurrency: 3,
  retryAttempts: 2,
  retryDelay: 1000
});

// Cola de envío de correos
expressQueue.createQueue('envio-correos', {
  concurrency: 2,
  retryAttempts: 3,
  retryDelay: 2000
});

// Cola de procesamiento de pagos
expressQueue.createQueue('procesamiento-pagos', {
  concurrency: 1,
  retryAttempts: 5,
  retryDelay: 3000
});
```

### Prioridades de tareas

Las tareas pueden asignarse con diferentes niveles de prioridad:

```javascript
// Tarea de alta prioridad (prioridad 0)
expressQueue.addTask('procesamiento-imagenes', procesarImagen, { nombre: 'urgente.jpg' }, 0);

// Tarea de prioridad media (prioridad 5)
expressQueue.addTask('procesamiento-imagenes', procesarImagen, { nombre: 'normal.jpg' }, 5);

// Tarea de baja prioridad (prioridad 10)
expressQueue.addTask('procesamiento-imagenes', procesarImagen, { nombre: 'opcional.jpg' }, 10);
```

### Gestión de colas mediante API

```javascript
// Pausar una cola
app.post('/pausar-cola/:queueName', (req, res) => {
  const { queueName } = req.params;
  expressQueue.pauseQueue(queueName);
  res.json({ message: `Cola ${queueName} pausada` });
});

// Reanudar una cola
app.post('/reanudar-cola/:queueName', (req, res) => {
  const { queueName } = req.params;
  expressQueue.resumeQueue(queueName);
  res.json({ message: `Cola ${queueName} reanudada` });
});

// Limpiar una cola
app.post('/limpiar-cola/:queueName', (req, res) => {
  const { queueName } = req.params;
  expressQueue.clearQueue(queueName);
  res.json({ message: `Cola ${queueName} limpiada` });
});

// Reintentar tareas fallidas
app.post('/reintentar-fallidas/:queueName', (req, res) => {
  const { queueName } = req.params;
  expressQueue.retryFailedTasks(queueName);
  res.json({ message: `Reintentando tareas fallidas en cola ${queueName}` });
});
```

## API

### ExpressQueueIntegration

#### constructor(options = {})

- `options.concurrency`: Número de trabajadores concurrentes por defecto (por defecto: 1)
- `options.retryAttempts`: Número de reintentos por defecto (por defecto: 3)
- `options.retryDelay`: Retraso entre reintentos en ms por defecto (por defecto: 1000)

#### createQueue(queueName, options = {}, hooks = null)

Crea una cola con la configuración especificada.

- `queueName`: Nombre de la cola
- `options.concurrency`: Número de trabajadores concurrentes
- `options.retryAttempts`: Número de reintentos
- `options.retryDelay`: Retraso entre reintentos en ms
- `hooks`: Sistema de hooks para esta cola

#### addTask(queueName, task, data = {}, priority = 0)

Agrega una tarea a la cola especificada.

- `queueName`: Nombre de la cola
- `task`: Función que representa la tarea
- `data`: Datos para la tarea
- `priority`: Prioridad de la tarea (menor número = mayor prioridad)

#### start()

Inicia la ejecución de tareas en todas las colas.

#### stop()

Detiene la ejecución de tareas en todas las colas.

#### getStatus()

Obtiene el estado actual del sistema de colas.

#### retryFailedTasks(queueName)

Reintenta todas las tareas fallidas en la cola especificada.

#### queueMiddleware()

Middleware para inyectar el sistema de colas en las solicitudes de Express.

#### pauseQueue(queueName)

Pausa la cola especificada.

#### resumeQueue(queueName)

Reanuda la cola especificada.

#### clearQueue(queueName)

Limpia las tareas pendientes de la cola especificada.

## Repositorio

Código fuente disponible en: https://gitlab.com/bytedogssyndicate1/express-queued

## Licencia

Apache 2.0