// Google Apps Script Backend for Competition Scorer
// This file should be deployed as a Web App in Google Apps Script

// Spreadsheet configuration
const SPREADSHEET_ID = '1XkhW6e5qbVGG1fDVe5j6RFdjouJiPiDtdyeWfSGuR34'; // Replace with your Google Sheets ID

// Main function to handle POST requests
function doPost(e) {
  try {
    const request = JSON.parse(e.postData.contents);
    const action = request.action;
    const data = request.data;
    
    let result;
    
    switch(action) {
      case 'createCompetition':
        result = createCompetition(data);
        break;
      case 'getCompetitions':
        result = getCompetitions(data.hosterId);
        break;
      case 'getCompetition':
        result = getCompetition(data.competitionId);
        break;
      case 'updateMatch':
        result = updateMatch(data);
        break;
      default:
        throw new Error('Unknown action: ' + action);
    }
    
    return ContentService
      .createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
      
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({ 
        error: error.toString() 
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// Handle GET requests (optional, for testing)
function doGet(e) {
  return ContentService
    .createTextOutput('Competition Scorer API is running')
    .setMimeType(ContentService.MimeType.TEXT);
}

// Get or create spreadsheet
function getSpreadsheet() {
  try {
    if (SPREADSHEET_ID === 'YOUR_SPREADSHEET_ID_HERE') {
      // Create a new spreadsheet if ID not set
      const ss = SpreadsheetApp.create('Competition Scorer Data');
      Logger.log('Created new spreadsheet with ID: ' + ss.getId());
      return ss;
    }
    return SpreadsheetApp.openById(SPREADSHEET_ID);
  } catch (error) {
    // If spreadsheet doesn't exist, create new one
    const ss = SpreadsheetApp.create('Competition Scorer Data');
    Logger.log('Created new spreadsheet with ID: ' + ss.getId());
    return ss;
  }
}

// Get or create a sheet
function getOrCreateSheet(sheetName) {
  const ss = getSpreadsheet();
  let sheet = ss.getSheetByName(sheetName);
  
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    
    // Initialize headers based on sheet type
    if (sheetName === 'Competitions') {
      sheet.getRange(1, 1, 1, 7).setValues([[
        'ID', 'Hoster ID', 'Name', 'Type', 'Created', 'Data', 'Last Updated'
      ]]);
    } else if (sheetName === 'Matches') {
      sheet.getRange(1, 1, 1, 7).setValues([[
        'ID', 'Competition ID', 'Team 1', 'Team 2', 'Score 1', 'Score 2', 'Updated'
      ]]);
    }
    
    // Format headers
    sheet.getRange(1, 1, 1, sheet.getLastColumn())
      .setFontWeight('bold')
      .setBackground('#4285f4')
      .setFontColor('#ffffff');
  }
  
  return sheet;
}

// Create a new competition
function createCompetition(competitionData) {
  const sheet = getOrCreateSheet('Competitions');
  const timestamp = new Date().toISOString();
  
  // Convert competition data to JSON string for storage
  const dataJson = JSON.stringify(competitionData);
  
  // Add to sheet
  sheet.appendRow([
    competitionData.id,
    competitionData.hosterId,
    competitionData.name,
    competitionData.type,
    competitionData.created,
    dataJson,
    timestamp
  ]);
  
  // Also create a dedicated sheet for this competition's matches
  createCompetitionMatchesSheet(competitionData);
  
  return { 
    success: true, 
    competitionId: competitionData.id,
    message: 'Competition created successfully'
  };
}

// Create a dedicated sheet for competition matches
function createCompetitionMatchesSheet(competition) {
  const ss = getSpreadsheet();
  const sheetName = 'COMP_' + competition.id;
  
  let sheet = ss.getSheetByName(sheetName);
  if (sheet) {
    ss.deleteSheet(sheet);
  }
  
  sheet = ss.insertSheet(sheetName);
  
  // Set up headers
  const headers = ['Match ID', 'Group/Round', 'Team 1', 'Team 2', 'Score 1', 'Score 2', 'Status', 'Updated'];
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  sheet.getRange(1, 1, 1, headers.length)
    .setFontWeight('bold')
    .setBackground('#34a853')
    .setFontColor('#ffffff');
  
  // Add competition info
  sheet.getRange('A2').setValue('Competition: ' + competition.name);
  sheet.getRange('A3').setValue('Type: ' + competition.type);
  sheet.getRange('A4').setValue('Created: ' + competition.created);
  
  // Add matches
  if (competition.matches && competition.matches.length > 0) {
    const matchRows = competition.matches.map(match => [
      match.id,
      match.group || match.round || '',
      match.team1,
      match.team2,
      match.score1 !== null ? match.score1 : '',
      match.score2 !== null ? match.score2 : '',
      match.status || 'pending',
      new Date().toISOString()
    ]);
    
    sheet.getRange(6, 1, matchRows.length, headers.length).setValues(matchRows);
  }
  
  return sheet;
}

// Get all competitions for a hoster
function getCompetitions(hosterId) {
  const sheet = getOrCreateSheet('Competitions');
  const data = sheet.getDataRange().getValues();
  
  // Skip header row
  const competitions = [];
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    if (row[1] === hosterId) { // Hoster ID column
      try {
        const competitionData = JSON.parse(row[5]); // Data column
        competitions.push(competitionData);
      } catch (error) {
        Logger.log('Error parsing competition data: ' + error);
      }
    }
  }
  
  return { competitions: competitions };
}

// Get a specific competition
function getCompetition(competitionId) {
  const sheet = getOrCreateSheet('Competitions');
  const data = sheet.getDataRange().getValues();
  
  // Find competition
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    if (row[0] === competitionId) { // ID column
      try {
        const competitionData = JSON.parse(row[5]); // Data column
        
        // Get latest match data from dedicated sheet
        const matchesSheet = getSpreadsheet().getSheetByName('COMP_' + competitionId);
        if (matchesSheet) {
          const matchData = matchesSheet.getDataRange().getValues();
          const matches = [];
          
          // Start from row 6 (after headers and info)
          for (let j = 5; j < matchData.length; j++) {
            const matchRow = matchData[j];
            if (matchRow[0]) { // Has match ID
              matches.push({
                id: matchRow[0],
                group: matchRow[1],
                team1: matchRow[2],
                team2: matchRow[3],
                score1: matchRow[4] !== '' ? matchRow[4] : null,
                score2: matchRow[5] !== '' ? matchRow[5] : null,
                status: matchRow[6] || 'pending'
              });
            }
          }
          
          competitionData.matches = matches;
        }
        
        return { competition: competitionData };
      } catch (error) {
        Logger.log('Error parsing competition data: ' + error);
        throw error;
      }
    }
  }
  
  throw new Error('Competition not found');
}

// Update match score
function updateMatch(data) {
  const competitionId = data.competitionId;
  const matchId = data.matchId;
  const score1 = data.score1;
  const score2 = data.score2;
  
  // Update in competition matches sheet
  const matchesSheet = getSpreadsheet().getSheetByName('COMP_' + competitionId);
  if (!matchesSheet) {
    throw new Error('Competition not found');
  }
  
  const matchData = matchesSheet.getDataRange().getValues();
  
  // Find and update match
  for (let i = 5; i < matchData.length; i++) {
    if (matchData[i][0] === matchId) {
      // Update scores
      matchesSheet.getRange(i + 1, 5).setValue(score1); // Score 1
      matchesSheet.getRange(i + 1, 6).setValue(score2); // Score 2
      matchesSheet.getRange(i + 1, 7).setValue('completed'); // Status
      matchesSheet.getRange(i + 1, 8).setValue(new Date().toISOString()); // Updated
      
      // Update main competitions sheet
      updateCompetitionData(competitionId);
      
      return { 
        success: true,
        message: 'Match updated successfully'
      };
    }
  }
  
  throw new Error('Match not found');
}

// Update competition data in main sheet
function updateCompetitionData(competitionId) {
  const sheet = getOrCreateSheet('Competitions');
  const data = sheet.getDataRange().getValues();
  
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === competitionId) {
      // Get updated competition data
      const competitionData = JSON.parse(data[i][5]);
      
      // Get latest matches from dedicated sheet
      const matchesSheet = getSpreadsheet().getSheetByName('COMP_' + competitionId);
      if (matchesSheet) {
        const matchData = matchesSheet.getDataRange().getValues();
        const matches = [];
        
        for (let j = 5; j < matchData.length; j++) {
          const matchRow = matchData[j];
          if (matchRow[0]) {
            matches.push({
              id: matchRow[0],
              group: matchRow[1],
              team1: matchRow[2],
              team2: matchRow[3],
              score1: matchRow[4] !== '' ? matchRow[4] : null,
              score2: matchRow[5] !== '' ? matchRow[5] : null,
              status: matchRow[6] || 'pending'
            });
          }
        }
        
        competitionData.matches = matches;
      }
      
      // Update in sheet
      sheet.getRange(i + 1, 6).setValue(JSON.stringify(competitionData));
      sheet.getRange(i + 1, 7).setValue(new Date().toISOString());
      break;
    }
  }
}

// Utility function to initialize sample data (for testing)
function initializeSampleData() {
  const hosterId = 'DEMO_HOST';
  
  const sampleCompetition = {
    id: 'comp_' + Date.now(),
    hosterId: hosterId,
    name: '2024 春季聯賽',
    type: 'group',
    participants: ['隊伍 A', '隊伍 B', '隊伍 C', '隊伍 D', '隊伍 E', '隊伍 F'],
    created: new Date().toISOString().split('T')[0],
    numGroups: 2,
    groups: [
      { name: 'A', teams: ['隊伍 A', '隊伍 B', '隊伍 C'] },
      { name: 'B', teams: ['隊伍 D', '隊伍 E', '隊伍 F'] }
    ],
    matches: []
  };
  
  // Generate matches
  sampleCompetition.groups.forEach(group => {
    const teams = group.teams;
    for (let i = 0; i < teams.length; i++) {
      for (let j = i + 1; j < teams.length; j++) {
        sampleCompetition.matches.push({
          id: 'match_' + Date.now() + '_' + sampleCompetition.matches.length,
          group: group.name,
          team1: teams[i],
          team2: teams[j],
          score1: null,
          score2: null,
          status: 'pending'
        });
      }
    }
  });
  
  createCompetition(sampleCompetition);
  
  Logger.log('Sample data initialized');
  Logger.log('Hoster ID: ' + hosterId);
  Logger.log('Competition ID: ' + sampleCompetition.id);
}
