const express = require('express');
const bodyParser = require('body-parser');
const cookieParser = require('cookie-parser');
const path = require('path');

const { getOrCreateDeviceId } = require('./cookieManager');
const { saveToJsonByClass } = require('./jsonManager');

const app = express();
const PORT = 3000;

app.use(cookieParser());
app.use(bodyParser.json());

// Servir o frontend
app.use(express.static(path.join(__dirname, '../public')));

// Rota para coleta de dados da biblioteca fingerprint-rs
// app.post('/fingerprint-rs', async (req, res) => {
//   req = flattenedJsonToCsv(req);
//   await handleClassRequest(req, res, 'fingerprint-rs');
// });

app.post('/fingerprint-rs', async (req, res) => {
  try {
    const { lab, attributes, ...outrosCampos } = req.body;

    if (!attributes) {
      return res.status(400).json({ error: 'Atributos ausentes no body.' });
    }

    const deviceId = getOrCreateDeviceId(req, res);

    // Flatten apenas o attributes
    const flattenedAttributes = Object.fromEntries(flattenGenerator(attributes));

    // Junta tudo em um único objeto plano
    const finalData = {
      deviceId,
      lab,
      ...outrosCampos,
      ...flattenedAttributes,
    };

  // Salvar como JSON
  await saveToJsonByClass(finalData, 'fingerprint-rs');

    res.status(200).json({ message: `Dados de fingerprint-rs recebidos.` });

  } catch (error) {
    console.error('❌ Erro ao processar o JSON para CSV:', error);
    res.status(500).send('Erro ao processar o JSON para CSV.');
  }
});


// Rota para dados de microbenchmarking em c++
app.post('/fingerprint-cpp', async (req, res) => {
  await handleClassRequest(req, res, 'fingerprint-cpp');
});

// Função de tratamento genérico
async function handleClassRequest(req, res, className) {
  const deviceId = getOrCreateDeviceId(req, res);
  const { lab, attributes } = req.body;

  const finalData = {
    deviceId,
    lab,
    ...attributes
  };

  await saveToJsonByClass(finalData, className);
  res.status(200).json({ message: `Dados de ${className} recebidos.` });
}

async function handleClassRSRequest(req, res, className, csvContent) {
  const deviceId = getOrCreateDeviceId(req, res);
  const { lab, attributes } = req.body;

  const finalData = {
    deviceId,
    lab,
    ...attributes
  };

  // Aqui você pode usar o csvContent se quiser salvar o CSV,
  // ou continuar salvando o finalData como antes
  await saveToJsonByClass(finalData, className);

  res.status(200).json({ message: `Dados de ${className} recebidos.` });
}

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});


function* flattenGenerator(obj, prefix = '') {
  for (const key in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      const path = prefix ? `${prefix}.${key}` : key;
      const value = obj[key];
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        yield* flattenGenerator(value, path);
      } else {
        yield [path, value];
      }
    }
  }
}

// function flattenedJsonToCsv(obj) {
//   const flattenedEntries = flattenGenerator(obj);
//   const headers = [];
//   const values = [];

//   for (const [path, value] of flattenedEntries) {
//     headers.push(path);
//     values.push(
//       typeof value === 'string' && (value.includes(',') || value.includes('"') || value.includes('\n'))
//         ? `"${value.replace(/"/g, '""')}"`
//         : value
//     );
//   }

//   return `${headers.join(',')}\n${values.join(',')}`;
// }