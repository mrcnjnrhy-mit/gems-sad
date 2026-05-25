const fs = require('fs');
const csv = require('csv-parser');
const { format } = require('fast-csv');
const XLSX = require('xlsx');
const logger = require('../utils/logger');

/**
 * Parse a CSV file and return array of objects
 */
const parseCSV = (filePath) => {
  return new Promise((resolve, reject) => {
    const results = [];
    const errors = [];
    let rowNumber = 0;

    fs.createReadStream(filePath)
      .pipe(
        csv({
          mapHeaders: ({ header }) => header.trim().toLowerCase().replace(/\s+/g, '_'),
          skipEmptyLines: true,
        })
      )
      .on('data', (row) => {
        rowNumber++;
        // Clean up each field
        const cleanRow = {};
        Object.keys(row).forEach((key) => {
          cleanRow[key] = typeof row[key] === 'string' ? row[key].trim() : row[key];
        });
        results.push({ ...cleanRow, _rowNumber: rowNumber });
      })
      .on('error', (err) => {
        reject(new Error(`CSV parsing error: ${err.message}`));
      })
      .on('end', () => {
        resolve(results);
      });
  });
};

/**
 * Generate CSV string from array of objects
 */
const generateCSV = (data, columns) => {
  return new Promise((resolve, reject) => {
    const chunks = [];

    const headers = columns.map((c) => c.header || c.key);
    const csvStream = format({
      headers: headers,
      writeHeaders: true,
    });

    csvStream
      .on('data', (chunk) => chunks.push(chunk))
      .on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')))
      .on('error', reject);

    data.forEach((row) => {
      const mappedRow = {};
      columns.forEach((col, idx) => {
        const header = col.header || col.key;
        const value = col.accessor ? col.accessor(row) : row[col.key];
        mappedRow[header] = value !== null && value !== undefined ? String(value) : '';
      });
      csvStream.write(mappedRow);
    });

    csvStream.end();
  });
};

/**
 * Generate Excel buffer from data
 */
const generateExcel = (sheets) => {
  const workbook = XLSX.utils.book_new();

  sheets.forEach(({ name, data, columns }) => {
    const headers = columns.map((c) => c.header || c.key);

    const rows = data.map((row) => {
      return columns.map((col) => {
        const value = col.accessor ? col.accessor(row) : row[col.key];
        return value !== null && value !== undefined ? value : '';
      });
    });

    const sheetData = [headers, ...rows];
    const worksheet = XLSX.utils.aoa_to_sheet(sheetData);

    // Auto-width columns
    const colWidths = headers.map((h, i) => {
      const maxLen = Math.max(
        h.length,
        ...rows.map((row) => String(row[i] || '').length)
      );
      return { wch: Math.min(50, maxLen + 2) };
    });
    worksheet['!cols'] = colWidths;

    // Header styling (bold)
    headers.forEach((_, colIdx) => {
      const cellRef = XLSX.utils.encode_cell({ r: 0, c: colIdx });
      if (worksheet[cellRef]) {
        worksheet[cellRef].s = { font: { bold: true } };
      }
    });

    XLSX.utils.book_append_sheet(workbook, worksheet, name.substring(0, 31));
  });

  return XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
};

/**
 * Validate faculty CSV row
 */
const validateFacultyRow = (row, rowNumber) => {
  const errors = [];
  const required = ['employee_id', 'first_name', 'last_name', 'sex', 'department', 'college', 'employment_type', 'position'];

  required.forEach((field) => {
    if (!row[field] || !row[field].trim()) {
      errors.push(`Row ${rowNumber}: ${field} is required`);
    }
  });

  if (row.sex && !['Male', 'Female', 'Prefer not to say'].includes(row.sex)) {
    errors.push(`Row ${rowNumber}: sex must be Male, Female, or "Prefer not to say"`);
  }

  if (row.employment_type && !['Full-time', 'Part-time', 'Contract of Service', 'Job Order'].includes(row.employment_type)) {
    errors.push(`Row ${rowNumber}: employment_type must be Full-time, Part-time, Contract of Service, or Job Order`);
  }

  return errors;
};

/**
 * Validate student CSV row
 */
const validateStudentRow = (row, rowNumber) => {
  const errors = [];
  const required = ['student_id', 'first_name', 'last_name', 'sex', 'course', 'college', 'year_level'];

  required.forEach((field) => {
    if (!row[field] || !row[field].trim()) {
      errors.push(`Row ${rowNumber}: ${field} is required`);
    }
  });

  if (row.sex && !['Male', 'Female', 'Prefer not to say'].includes(row.sex)) {
    errors.push(`Row ${rowNumber}: sex must be Male, Female, or "Prefer not to say"`);
  }

  const validYearLevels = ['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year', 'Graduate'];
  if (row.year_level && !validYearLevels.includes(row.year_level)) {
    errors.push(`Row ${rowNumber}: year_level must be one of: ${validYearLevels.join(', ')}`);
  }

  return errors;
};

/**
 * Clean up uploaded file
 */
const cleanupFile = (filePath) => {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (err) {
    logger.error('Failed to cleanup file:', err.message);
  }
};

module.exports = {
  parseCSV,
  generateCSV,
  generateExcel,
  validateFacultyRow,
  validateStudentRow,
  cleanupFile,
};
