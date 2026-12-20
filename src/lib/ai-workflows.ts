export type AiWorkflow = {
  slug: string;
  name: string;
  description: string;
  columns: string[];
  example: string;
  group: string;
  image: boolean;
};

function workflow(name: string, description: string, columns: string[], example: string) {
  return { slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), name, description, columns, example };
}

export const workflowGroups = [
  { title: "Meetings and handovers", image: false, tools: [
    workflow("Meeting Action Tracker", "Extract assigned actions, owners and deadlines from meeting notes.", ["Action","Owner","Due","Source"], "Rina will send the revised agenda before Friday."),
    workflow("Decision Log", "Identify settled decisions and the reasons given for them.", ["Decision","Rationale","Decided by","Evidence"], "We chose the Saturday venue because the weekday option was full."),
    workflow("Open Question Register", "Collect unresolved questions and the information needed to answer them.", ["Question","Missing information","Who to ask"], "We still need the venue capacity before we publish the invitation."),
    workflow("Shift Handover", "Organize completed work, ongoing tasks and blockers for the next shift.", ["Work item","State","Next step","Notes"], "The projector is installed. The next shift should check its HDMI cable."),
    workflow("Meeting Agenda Planner", "Turn meeting goals and available time into a proposed agenda.", ["Topic","Desired outcome","Time allocation"], "Plan a 30-minute review of delivery delays and agree on a new schedule."),
  ] },
  { title: "Study and teaching", image: false, tools: [
    workflow("Flashcard Maker", "Build question-and-answer cards that test one idea at a time.", ["Front","Back"], "Evaporation changes liquid water into water vapor."),
    workflow("Multiple Choice Quiz", "Create assessment questions with four choices, an answer key and an explanation.", ["Question","A","B","C","D","Answer","Explanation"], "A right triangle has one angle of 90 degrees."),
    workflow("Lesson Planner", "Turn a learning objective and student level into sequenced teaching activities.", ["Stage","Activity","Materials","Check for understanding"], "Teach fractions to fourth graders using paper circles in 30 minutes."),
    workflow("Grading Rubric", "Create observable criteria and three performance levels for an assignment.", ["Criterion","Beginning","Proficient","Advanced"], "Grade a five-minute talk on a local environmental project."),
    workflow("Misconception Coach", "Identify likely learner misconceptions and propose checks and corrective examples.", ["Concept","Possible misconception","Diagnostic question","Correction"], "Students often think a larger denominator always means a larger fraction."),
  ] },
  { title: "Writing and editing", image: false, tools: [
    workflow("Proofreading Markup", "Locate spelling, grammar and punctuation issues and give precise corrections.", ["Original wording","Correction","Reason"], "The files was ready yesterday, but nobody have reviewed them."),
    workflow("Plain Language Editor", "Rewrite dense passages in everyday language while preserving facts.", ["Source passage","Plain language version"], "Applicants are required to furnish documentary evidence prior to commencement."),
    workflow("Consistency Editor", "Detect conflicting terminology, capitalization and naming across a draft.", ["Variant","Preferred wording","Where it occurs","Reason"], "The guide uses sign-in, login and Log In for the same button."),
    workflow("Article Outline", "Build an article structure with a purpose and supporting point for each section.", ["Heading","Section purpose","Supporting point"], "Write about starting a neighbourhood book exchange with a small budget."),
    workflow("Headline Workshop", "Draft distinct headlines for different editorial angles on the supplied story.", ["Headline","Angle","Best audience"], "A student club restored the town's abandoned reading room."),
  ] },
  { title: "Product design", image: false, tools: [
    workflow("User Story Builder", "Translate product goals into user stories and a testable outcome.", ["User","Need","Benefit","Acceptance condition"], "Volunteers need to reserve a shift without contacting the coordinator."),
    workflow("Journey Mapper", "Map user steps, expectations and friction from a described experience.", ["Stage","User action","Friction","Opportunity"], "A guest signs up, verifies email and books a class on a mobile phone."),
    workflow("Usability Test Planner", "Create neutral tasks and observation criteria for a moderated session.", ["Task","Participant prompt","Success signal","Observation"], "Test whether first-time visitors can find and download a receipt."),
    workflow("Interface Copy Kit", "Write concise control labels, hints, error messages and confirmations for a flow.", ["UI state","Placement","Copy"], "Create an interface that lets someone replace an uploaded profile photo."),
    workflow("Feedback Theme Finder", "Cluster user feedback and cite the comments that support each theme.", ["Theme","Customer quote","Implication"], "Two customers say the pickup map is hard to read. Another asks for weekend delivery."),
  ] },
  { title: "Documentation", image: false, tools: [
    workflow("Release Notes Writer", "Turn a change list into user-facing release entries grouped by impact.", ["Change type","Release note","User impact"], "Added offline drafts. Fixed lost edits when switching tabs."),
    workflow("How-to Guide", "Build a sequential guide with prerequisites and a completion check per step.", ["Step","Instruction","Expected result"], "To export contacts, open People, select a group and choose Export CSV."),
    workflow("FAQ Builder", "Derive likely questions and source-grounded answers from a policy or guide.", ["Question","Answer","Source detail"], "The library opens at nine. Members can borrow three books for two weeks."),
    workflow("API Reference Writer", "Document supplied API fields, types and usage from example requests and responses.", ["Field or endpoint","Type or method","Purpose","Example"], "GET /books returns an array of objects with title and author strings."),
    workflow("Troubleshooting Guide", "Organize supplied symptoms and known fixes into diagnostic steps.", ["Symptom","Check","Suggested fix","Verify"], "If a label prints blank, check the roll orientation and run a test print."),
  ] },
  { title: "Research and interviews", image: false, tools: [
    workflow("Interview Guide", "Create open questions, follow-up probes and their research purpose.", ["Question","Probe","Research goal"], "Interview commuters about choosing between a bicycle and the bus."),
    workflow("Evidence Matrix", "Map claims to supporting quotations and flag gaps in the supplied evidence.", ["Claim","Evidence from source","Limitation"], "Attendance rose from 20 to 30 after the venue changed. No survey was run."),
    workflow("Timeline Extractor", "Extract dated events and preserve uncertain dates as written.", ["Date or period","Event","Source wording"], "The pilot started in March 2025. A second workshop followed on 17 April."),
    workflow("Survey Designer", "Turn a research objective into neutral survey items and response options.", ["Question","Response type","Options or scale"], "Find out why visitors leave the museum before reaching the final room."),
    workflow("Qualitative Coding", "Apply descriptive codes to interview excerpts and retain supporting quotes.", ["Excerpt","Code","Analytic note"], "I share a laptop with my sister, so I only study online in the evening."),
  ] },
  { title: "Project planning", image: false, tools: [
    workflow("Milestone Planner", "Break a brief into deliverable milestones with completion criteria.", ["Milestone","Deliverable","Exit criterion","Dependency"], "Launch a school newsletter in four weeks with three volunteer writers."),
    workflow("Dependency Map", "Identify prerequisites and dependent work from a project description.", ["Prerequisite","Dependent task","Reason"], "The invitation goes out after we have a venue and a confirmed date."),
    workflow("Risk Register", "Propose project delivery risks, early indicators and practical mitigations.", ["Risk","Early indicator","Mitigation","Suggested owner"], "An outdoor book fair depends on volunteers and rented tents."),
    workflow("Responsibility Matrix", "Propose accountable, responsible and consulted roles for each activity.", ["Activity","Responsible","Accountable","Consulted"], "The editor approves stories, writers draft them and a designer lays them out."),
    workflow("Retrospective Board", "Sort team observations into things to keep, change and try next.", ["Observation","Category","Next experiment"], "Pair reviews helped. Late scope changes delayed testing. Try a Friday cutoff."),
  ] },
  { title: "Customer operations", image: false, tools: [
    workflow("Support Triage", "Categorize support messages and suggest a routing queue and first response.", ["Issue","Category","Suggested queue","First response"], "My invoice arrived twice and my delivery address is still outdated."),
    workflow("Customer Reply Draft", "Draft useful replies for each concern using only supplied policies and facts.", ["Concern","Reply","Follow-up needed"], "A customer asks about a delayed parcel. Tracking shows arrival tomorrow."),
    workflow("Service Checklist", "Turn a service procedure into observable checks and completion criteria.", ["Checkpoint","How to verify","Pass condition"], "Before collection, confirm the order number, inspect packaging and print a receipt."),
    workflow("Ticket Reproduction Steps", "Extract the environment, steps, expected result and observed result from a bug report.", ["Environment","Step","Expected","Observed"], "On mobile Safari, opening My Orders and tapping Export shows a blank page."),
    workflow("Knowledge Base Gap Finder", "Compare support questions with supplied documentation and identify missing answers.", ["Question","Existing coverage","Missing detail","Proposed article"], "Question: can I reschedule twice? Guide: members may reschedule a booking."),
  ] },
  { title: "Language and accessibility", image: false, tools: [
    workflow("Segment Translator", "Translate source segments into the chosen output language while preserving names, values and placeholders.", ["Source","Translation"], "Selamat datang, {name}. Pesanan nomor 42 sudah siap."),
    workflow("Terminology Glossary", "Extract domain terms with contextual definitions and examples from a passage.", ["Term","Definition","Source example"], "In weaving, the warp runs lengthwise and the weft crosses it."),
    workflow("Idiom Explainer", "Identify figurative wording and explain its meaning in context.", ["Expression","Meaning","Plain paraphrase"], "When the projector failed, Rafi saved the day by drawing the diagram."),
    workflow("Localization Review", "Review paired source and translated copy for meaning, tone and placeholder preservation.", ["Source","Translation issue","Suggested correction"], "English: Save {count} files. Indonesian: Simpan file."),
    workflow("Accessible Link Labels", "Rewrite ambiguous link labels using the destination and surrounding text.", ["Original label","Destination","Proposed label"], "Click here links to the annual report PDF. Learn more links to the volunteer timetable."),
  ] },
  { title: "Creative production", image: false, tools: [
    workflow("Storyboard Planner", "Convert a scene description into ordered visual panels and suggested framing.", ["Panel","Action","Framing","Transition"], "A small boat crosses the lake at dawn and arrives at a lantern-lit dock."),
    workflow("Shot List", "Break a production brief into shots with framing and coverage notes.", ["Shot","Subject","Camera framing","Coverage note"], "Film a ceramicist preparing clay, shaping a bowl, and opening the kiln."),
    workflow("Podcast Run Sheet", "Plan podcast segments, host cues and timing from the episode brief.", ["Segment","Host cue","Time budget","Transition"], "Make a 12-minute episode about a community garden with one guest."),
    workflow("Content Calendar", "Schedule distinct posts against supplied dates, channels and audience needs.", ["Date or slot","Channel","Topic","Call to action"], "Plan three posts for the week before a Saturday craft market."),
    workflow("Character Continuity Sheet", "Extract character details and flag continuity questions across scenes.", ["Character","Established detail","Scene evidence","Continuity question"], "Nia leaves her blue scarf at home in scene one. In scene two she lends it to Rio."),
  ] },
  { title: "Visual analysis", image: true, tools: [
    workflow("Image Transcription", "Transcribe visible text in reading order. Mark uncertain or unreadable characters.", ["Region","Transcription","Uncertainty"], "Preserve line breaks and the original spelling."),
    workflow("Chart Data Reader", "Read chart series, labels and values. Distinguish labelled values from visual estimates.", ["Series","Label","Value","Basis"], "Use the chart legend and retain the displayed units."),
    workflow("Receipt Line Reader", "Read itemized receipt lines, quantities and printed prices without guessing missing values.", ["Item","Quantity","Unit price","Line total"], "Preserve the printed currency and decimal separator."),
    workflow("Diagram Connections", "Trace visible labelled components and arrow directions in a diagram.", ["From","To","Connection label","Visual evidence"], "Record each visible connection once."),
    workflow("Photo Composition Review", "Assess framing, light and visual balance and suggest specific edits.", ["Area","Observation","Suggested edit"], "Focus on framing and lighting."),
  ] },
];

export const aiWorkflows: AiWorkflow[] = workflowGroups.flatMap(group =>
  group.tools.map(tool => ({ ...tool, group: group.title, image: group.image })));
