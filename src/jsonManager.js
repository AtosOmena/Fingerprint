const fs = require('fs');
const path = require('path');

async function saveToJsonByClass(data, className) {
  const filePath = path.join(__dirname, '../data', `${className}.json`);
  let records = [];

  if (fs.existsSync(filePath)) {
    const fileContent = fs.readFileSync(filePath, 'utf8');
    try {
      records = JSON.parse(fileContent);
      if (!Array.isArray(records)) records = [];
    } catch {
      records = [];
    }
  }

  records.push(data);
  fs.writeFileSync(filePath, JSON.stringify(records, null, 2), 'utf8');
}

module.exports = { saveToJsonByClass };
