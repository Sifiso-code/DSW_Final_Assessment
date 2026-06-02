app.post("/tickets/import", async (req, res) => {
    const dataToProcess = req.body; 
    
    let totalProcessed = 0;
    let totalInserted = 0;
    let totalRejected = 0;
    const rejectedTicketIds = [];
    const reasons = [];

    const seenTicketIds = new Set();

    for (let record of dataToProcess) {
        totalProcessed++;
        const currentId = record.ticketId || "UNKNOWN";

        try {
            
            if (seenTicketIds.has(record.ticketId)) {
                totalRejected++;
                rejectedTicketIds.push(currentId);
                reasons.push(`Rejected: Duplicate ID '${currentId}' within the import batch.`);
                continue;
            }

            
            if (record.ticketId) {
                const existingTicket = await Ticket.findOne({ ticketId: record.ticketId });
                if (existingTicket) {
                    totalRejected++;
                    rejectedTicketIds.push(currentId);
                    reasons.push(`Rejected: Duplicate ID '${currentId}' already exists in database.`);
                    continue;
                }
            }

          
            const newTicket = new Ticket(record);
            await newTicket.validate();

           
            await newTicket.save();
            totalInserted++;
            
            if (record.ticketId) {
                seenTicketIds.add(record.ticketId);
            }

        } catch (error) {
            totalRejected++;
            rejectedTicketIds.push(currentId);
           
            if (error.errors) {
                const errorMessages = Object.values(error.errors).map(err => err.message).join(", ");
                reasons.push(`Rejected: Validation - ${errorMessages}`);
            } else {
                reasons.push(`Rejected: Validation - ${error.message}`);
            }
        }
    }

    res.status(200).json({
        totalProcessed,
        totalInserted,
        totalRejected,
        rejectedTicketIds,
        reasons
    });
});