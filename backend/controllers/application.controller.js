import { Application } from "../models/application.model.js";

export const applyJob = async (req, res) => {
    try {
        const userId = req.id;
        const jobId = req.params.id;
        if (!jobId) {
            return res.status(400).json({
                message: "Job id is required.",
                success: false
            })
        };
        const inserted = await Application.apply(jobId, userId);
        if (!inserted) {
            return res.status(400).json({
                message: "You have already applied for this jobs",
                success: false
            });
        }

        return res.status(201).json({
            message:"Job applied successfully.",
            success:true
        })
    } catch (error) {
        if (error.code === "23503" && error.constraint === "applications_job_fkey") {
            return res.status(404).json({ message: "Job not found", success: false });
        }
        console.log(error);
        return res.status(500).json({ message: "Internal server error.", success: false });
    }
};

export const getAppliedJobs = async (req,res) => {
    try {
        const userId = req.id;
        const application = await Application.byApplicant(userId);
        return res.status(200).json({
            application,
            success:true
        })
    } catch (error) {
        console.log(error);
        return res.status(500).json({ message: "Internal server error.", success: false });
    }
}

// admin dekhega kitna user ne apply kiya hai
export const getApplicants = async (req,res) => {
    try {
        const jobId = req.params.id;
        const job = await Application.applicants(jobId);
        if(!job){
            return res.status(404).json({
                message:'Job not found.',
                success:false
            })
        };
        return res.status(200).json({
            job, 
            success:true,
            succees:true
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ message: "Internal server error.", success: false });
    }
}

export const updateStatus = async (req,res) => {
    try {
        const {status} = req.body;
        const applicationId = req.params.id;
        if(!status){
            return res.status(400).json({
                message:'status is required',
                success:false
            })
        };

        const normalized = String(status).toLowerCase();
        if (!["accepted", "rejected", "pending"].includes(normalized)) {
            return res.status(400).json({ message: "Invalid application status.", success: false });
        }
        if (!await Application.updateStatus(applicationId, normalized)) {
            return res.status(404).json({
                message:"Application not found.",
                success:false
            })
        };

        return res.status(200).json({
            message:"Status updated successfully.",
            success:true
        });

    } catch (error) {
        console.log(error);
        return res.status(500).json({ message: "Internal server error.", success: false });
    }
}