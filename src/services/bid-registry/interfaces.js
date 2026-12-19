// Bid Registry service (S3, Member 3) - interfaces (names from Level 1 / section 6.1.1)
const { defineInterface } = require('../../core/interface');

const ISealedBidController = defineInterface('ISealedBidController', ['submitBid', 'getMyBid']);
const IBidAdminController = defineInterface('IBidAdminController', ['setUpTender', 'openBids', 'getRecords']);
const IBidQueryController = defineInterface('IBidQueryController', ['rankValidBids', 'findHighest', 'getBidsOf', 'hasBids']);

const ISealedBid = defineInterface('ISealedBid', ['submitBid', 'getMyBid']);                 // FR10
const IBidAdmin = defineInterface('IBidAdmin', ['setUpTender', 'openBids', 'getRecords']);    // FR9, FR10.4-10.6, FR12
const IBidQuery = defineInterface('IBidQuery', ['rankValidBids', 'findHighest', 'getBidsOf', 'hasBids']);   // FR11

const IBidDB = defineInterface('IBidDB', ['saveTender', 'findTender', 'saveBid', 'findBidsByAuction', 'findBidsByUser', 'findBid', 'countBidsForVehicle']);
const IBidCipher = defineInterface('IBidCipher', ['newKey', 'encrypt', 'decrypt', 'hash']);

module.exports = { ISealedBidController, IBidAdminController, IBidQueryController, ISealedBid, IBidAdmin, IBidQuery, IBidDB, IBidCipher };
