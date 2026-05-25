import api from './api';
import { saveAs } from 'file-saver';

const downloadFile = (response, defaultFilename) => {
  const contentDisposition = response.headers['content-disposition'];
  let filename = defaultFilename;
  if (contentDisposition) {
    const match = contentDisposition.match(/filename=([^;]+)/);
    if (match) filename = match[1].replace(/"/g, '');
  }
  saveAs(new Blob([response.data]), filename);
};

export const reportService = {
  generateFacultyReport: async (params = {}) => {
    const response = await api.get('/reports/faculty', { params, responseType: 'blob' });
    const ext = params.format === 'csv' ? 'csv' : 'xlsx';
    downloadFile(response, `faculty_report.${ext}`);
    return response;
  },

  generateStudentReport: async (params = {}) => {
    const response = await api.get('/reports/students', { params, responseType: 'blob' });
    const ext = params.format === 'csv' ? 'csv' : 'xlsx';
    downloadFile(response, `student_report.${ext}`);
    return response;
  },

  generateProgramReport: async (params = {}) => {
    const response = await api.get('/reports/programs', { params, responseType: 'blob' });
    const ext = params.format === 'csv' ? 'csv' : 'xlsx';
    downloadFile(response, `program_report.${ext}`);
    return response;
  },

  generateBeneficiaryReport: async (params = {}) => {
    const response = await api.get('/reports/beneficiaries', { params, responseType: 'blob' });
    const ext = params.format === 'csv' ? 'csv' : 'xlsx';
    downloadFile(response, `beneficiary_report.${ext}`);
    return response;
  },

  generateAnnualReport: async (params = {}) => {
    const response = await api.get('/reports/annual', { params, responseType: 'blob' });
    downloadFile(response, `GEMS_Annual_Report.xlsx`);
    return response;
  },
};
