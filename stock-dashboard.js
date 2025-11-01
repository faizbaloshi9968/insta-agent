/**
 * MOBPC Stock Dashboard
 * 
 * Provides a web interface for uploading and viewing inventory files
 * with automatic column mapping and data processing.
 */

document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const uploadArea = document.getElementById('uploadArea');
    const fileInput = document.getElementById('fileInput');
    const browseBtn = document.getElementById('browseBtn');
    const fileInfo = document.getElementById('fileInfo');
    const loader = document.getElementById('loader');
    const stockTableBody = document.getElementById('stockTableBody');
    const searchInput = document.getElementById('searchInput');
    const searchBtn = document.getElementById('searchBtn');
    
    // Stats Elements
    const totalProducts = document.getElementById('totalProducts');
    const totalItems = document.getElementById('totalItems');
    const totalValue = document.getElementById('totalValue');
    const outOfStock = document.getElementById('outOfStock');
    
    // Store data
    let stockData = [];
    let columnMapping = null;
    
    // Event Listeners
    browseBtn.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', handleFileSelect);
    uploadArea.addEventListener('dragover', handleDragOver);
    uploadArea.addEventListener('dragleave', handleDragLeave);
    uploadArea.addEventListener('drop', handleDrop);
    searchBtn.addEventListener('click', performSearch);
    searchInput.addEventListener('keyup', event => {
        if (event.key === 'Enter') performSearch();
    });
    
    // File Drop Handlers
    function handleDragOver(e) {
        e.preventDefault();
        e.stopPropagation();
        uploadArea.classList.add('highlight');
    }
    
    function handleDragLeave(e) {
        e.preventDefault();
        e.stopPropagation();
        uploadArea.classList.remove('highlight');
    }
    
    function handleDrop(e) {
        e.preventDefault();
        e.stopPropagation();
        uploadArea.classList.remove('highlight');
        
        const dt = e.dataTransfer;
        const files = dt.files;
        
        if (files.length) {
            fileInput.files = files;
            handleFileSelect({ target: fileInput });
        }
    }
    
    // File Processing
    function handleFileSelect(e) {
        const file = e.target.files[0];
        if (!file) return;
        
        const fileName = file.name;
        const fileExt = fileName.split('.').pop().toLowerCase();
        
        // Show file info
        fileInfo.style.display = 'block';
        fileInfo.innerHTML = `<strong>File:</strong> ${fileName} <br><strong>Size:</strong> ${formatFileSize(file.size)}`;
        
        // Show loader
        loader.style.display = 'block';
        
        if (['csv', 'xlsx', 'xls'].includes(fileExt)) {
            if (fileExt === 'csv') {
                readCSVFile(file);
            } else {
                readExcelFile(file);
            }
        } else {
            fileInfo.innerHTML = `<div class="alert alert-danger">Invalid file type. Please upload CSV or Excel files.</div>`;
            loader.style.display = 'none';
        }
    }
    
    function readCSVFile(file) {
        const reader = new FileReader();
        
        reader.onload = function(e) {
            const csvData = e.target.result;
            processCSVData(csvData);
            loader.style.display = 'none';
        };
        
        reader.onerror = function() {
            fileInfo.innerHTML = `<div class="alert alert-danger">Failed to read the CSV file.</div>`;
            loader.style.display = 'none';
        };
        
        reader.readAsText(file);
    }
    
    function processCSVData(csvData) {
        // Basic CSV parsing
        const lines = csvData.split(/\r\n|\n/);
        const headers = lines[0].split(',');
        
        const data = [];
        
        for (let i = 1; i < lines.length; i++) {
            if (!lines[i].trim()) continue;
            
            const values = lines[i].split(',');
            const row = {};
            
            for (let j = 0; j < headers.length; j++) {
                row[headers[j]] = values[j];
            }
            
            data.push(row);
        }
        
        // Process data with column mapping
        processStockData(data);
    }
    
    function readExcelFile(file) {
        const reader = new FileReader();
        
        reader.onload = function(e) {
            try {
                const data = new Uint8Array(e.target.result);
                const workbook = XLSX.read(data, { type: 'array' });
                const sheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[sheetName];
                const jsonData = XLSX.utils.sheet_to_json(worksheet);
                
                processStockData(jsonData);
            } catch (error) {
                fileInfo.innerHTML = `<div class="alert alert-danger">Failed to parse Excel file: ${error.message}</div>`;
            }
            
            loader.style.display = 'none';
        };
        
        reader.onerror = function() {
            fileInfo.innerHTML = `<div class="alert alert-danger">Failed to read the Excel file.</div>`;
            loader.style.display = 'none';
        };
        
        reader.readAsArrayBuffer(file);
    }
    
    function processStockData(data) {
        if (!data || data.length === 0) {
            fileInfo.innerHTML = `<div class="alert alert-warning">No data found in the file.</div>`;
            return;
        }
        
        // Analyze columns
        columnMapping = analyzeColumns(data[0]);
        
        // Process data with mapping
        stockData = data.map(record => {
            const item = {
                id: String(record[columnMapping.id] || ''),
                name: String(record[columnMapping.name] || ''),
                nameAr: columnMapping.nameAr ? String(record[columnMapping.nameAr] || '') : undefined,
                category: columnMapping.category ? String(record[columnMapping.category] || '') : undefined,
                brand: columnMapping.brand ? String(record[columnMapping.brand] || '') : undefined,
                price: parseNumber(record[columnMapping.price]),
                stock: parseNumber(record[columnMapping.stock]),
                location: columnMapping.location ? String(record[columnMapping.location] || '') : undefined,
                specs: columnMapping.specs ? String(record[columnMapping.specs] || '') : undefined,
                warranty: columnMapping.warranty ? String(record[columnMapping.warranty] || '') : undefined,
                originalData: { ...record }
            };
            
            return item;
        }).filter(item => item.id && item.name && (item.price !== undefined || item.stock !== undefined));
        
        // Update stats and table
        updateStats();
        updateTable(stockData);
        
        // Show success message
        fileInfo.innerHTML = `<div class="alert alert-success">
            <strong>Success!</strong> Loaded ${stockData.length} items from the file. 
            <br>Column mapping detected: ${Object.keys(columnMapping).join(', ')}
        </div>`;
    }
    
    // Column Analysis
    function analyzeColumns(sampleRecord) {
        const mapping = {
            id: '',
            name: '',
            price: '',
            stock: '',
        };
        
        const columnNames = Object.keys(sampleRecord);
        
        // Iterate through all column names and try to determine what they represent
        columnNames.forEach(column => {
            const lowerCol = column.toLowerCase();
            
            // Product ID detection
            if (
                /^(sku|id|product[_\s]?id|item[_\s]?id|code|product[_\s]?code)$/i.test(lowerCol) &&
                !mapping.id
            ) {
                mapping.id = column;
            }
            
            // Product name detection
            else if (
                /^(name|product[_\s]?name|title|item[_\s]?name|description|item|product|desc)$/i.test(lowerCol) &&
                !mapping.name
            ) {
                mapping.name = column;
            }
            
            // Arabic name detection
            else if (
                /^(arabic|name[_\s]?ar|arabic[_\s]?name|name[_\s]?arabic|title[_\s]?ar)$/i.test(lowerCol) &&
                !mapping.nameAr
            ) {
                mapping.nameAr = column;
            }
            
            // Price detection
            else if (
                /^(price|cost|amount|value|sale[_\s]?price|retail[_\s]?price)$/i.test(lowerCol) &&
                !mapping.price
            ) {
                mapping.price = column;
            }
            
            // Stock/quantity detection
            else if (
                /^(stock|quantity|qty|inventory|available|in[_\s]?stock|count|units)$/i.test(lowerCol) &&
                !mapping.stock
            ) {
                mapping.stock = column;
            }
            
            // Category detection
            else if (
                /^(category|cat|type|group|department)$/i.test(lowerCol) &&
                !mapping.category
            ) {
                mapping.category = column;
            }
            
            // Brand detection
            else if (
                /^(brand|manufacturer|maker|vendor|supplier|make)$/i.test(lowerCol) &&
                !mapping.brand
            ) {
                mapping.brand = column;
            }
            
            // Location detection
            else if (
                /^(location|store|warehouse|place|position|branch|outlet)$/i.test(lowerCol) &&
                !mapping.location
            ) {
                mapping.location = column;
            }
            
            // Specs detection
            else if (
                /^(spec|specs|specification|details|features|properties|technical)$/i.test(lowerCol) &&
                !mapping.specs
            ) {
                mapping.specs = column;
            }
            
            // Warranty detection
            else if (
                /^(warranty|guarantee|coverage|period)$/i.test(lowerCol) &&
                !mapping.warranty
            ) {
                mapping.warranty = column;
            }
        });
        
        // If we couldn't identify some crucial columns, make educated guesses
        if (!mapping.id) {
            // Try to find a column that looks like an ID (alphanumeric with possible dashes)
            for (const column of columnNames) {
                const sample = String(sampleRecord[column]);
                if (/^[A-Za-z0-9-]+$/.test(sample) && sample.length < 20) {
                    mapping.id = column;
                    break;
                }
            }
            // If still not found, use the first column
            if (!mapping.id && columnNames.length > 0) {
                mapping.id = columnNames[0];
            }
        }
        
        // If no name column identified, try to find a string column
        if (!mapping.name) {
            for (const column of columnNames) {
                const sample = sampleRecord[column];
                if (typeof sample === 'string' && sample.length > 3 && 
                    column !== mapping.id && column !== mapping.category) {
                    mapping.name = column;
                    break;
                }
            }
            // If still not found and id exists, use id as name
            if (!mapping.name && mapping.id) {
                mapping.name = mapping.id;
            }
        }
        
        // If no price column identified, try to find a numeric column
        if (!mapping.price) {
            for (const column of columnNames) {
                const sample = sampleRecord[column];
                if (!isNaN(parseFloat(sample)) && 
                    parseFloat(sample) > 0 && 
                    column !== mapping.stock) {
                    mapping.price = column;
                    break;
                }
            }
        }
        
        // If no stock column identified but we have a price, guess the other numeric column
        if (!mapping.stock && mapping.price) {
            for (const column of columnNames) {
                const sample = sampleRecord[column];
                if (!isNaN(parseFloat(sample)) && 
                    column !== mapping.price && 
                    parseFloat(sample) >= 0) {
                    mapping.stock = column;
                    break;
                }
            }
        }
        
        console.log('Column mapping detected:', mapping);
        return mapping;
    }
    
    // UI Updates
    function updateTable(data) {
        stockTableBody.innerHTML = '';
        
        if (!data || data.length === 0) {
            stockTableBody.innerHTML = '<tr><td colspan="7" class="text-center">No data available</td></tr>';
            return;
        }
        
        data.forEach(item => {
            const row = document.createElement('tr');
            
            row.innerHTML = `
                <td>${item.id}</td>
                <td>${item.name}</td>
                <td>${item.category || '-'}</td>
                <td>${item.brand || '-'}</td>
                <td>${formatPrice(item.price)}</td>
                <td>${item.stock > 0 ? item.stock : '<span class="text-danger">Out of Stock</span>'}</td>
                <td>${item.location || '-'}</td>
            `;
            
            stockTableBody.appendChild(row);
        });
    }
    
    function updateStats() {
        if (!stockData || stockData.length === 0) {
            resetStats();
            return;
        }
        
        let totalItemCount = 0;
        let totalValueSum = 0;
        let outOfStockCount = 0;
        
        stockData.forEach(item => {
            totalItemCount += item.stock;
            totalValueSum += item.stock * item.price;
            if (item.stock === 0) outOfStockCount++;
        });
        
        totalProducts.textContent = stockData.length;
        totalItems.textContent = totalItemCount;
        totalValue.textContent = formatPrice(totalValueSum);
        outOfStock.textContent = outOfStockCount;
    }
    
    function resetStats() {
        totalProducts.textContent = '0';
        totalItems.textContent = '0';
        totalValue.textContent = '0.00 OMR';
        outOfStock.textContent = '0';
    }
    
    function performSearch() {
        const query = searchInput.value.toLowerCase();
        
        if (!query) {
            updateTable(stockData);
            return;
        }
        
        const filteredData = stockData.filter(item => {
            return (
                item.id.toLowerCase().includes(query) ||
                item.name.toLowerCase().includes(query) ||
                (item.category && item.category.toLowerCase().includes(query)) ||
                (item.brand && item.brand.toLowerCase().includes(query)) ||
                (item.location && item.location.toLowerCase().includes(query))
            );
        });
        
        updateTable(filteredData);
    }
    
    // Helper Functions
    function parseNumber(value) {
        if (value === undefined || value === null) {
            return 0;
        }
        
        if (typeof value === 'number') {
            return value;
        }
        
        // Convert to string
        const str = String(value);
        
        // Remove currency symbols and non-numeric characters except decimal point
        const cleanStr = str.replace(/[^0-9.,-]/g, '')
            .replace(/,/g, '.');
        
        // Parse the cleaned string
        return parseFloat(cleanStr) || 0;
    }
    
    function formatPrice(price) {
        return `${parseFloat(price).toFixed(2)} OMR`;
    }
    
    function formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(1024));
        
        return `${(bytes / Math.pow(1024, i)).toFixed(2)} ${sizes[i]}`;
    }
    
    // Initialize
    resetStats();
});
