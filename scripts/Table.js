function checkRecordForm() {

    var systolic =
        parseFloat($("#txtTSH").val());

    var diastolic =
        parseFloat($("#txtThyroglobulin").val());

    var pulse =
        parseFloat($("#txtSynthroidDose").val());

    if ($("#datExamDate").val() === "") {
        return false;
    }

    if (isNaN(systolic)) {
        return false;
    }

    if (isNaN(diastolic)) {
        return false;
    }

    if (isNaN(pulse)) {
        return false;
    }

    if (systolic < 50 || systolic > 250) {
        return false;
    }

    if (diastolic < 30 || diastolic > 150) {
        return false;
    }

    if (pulse < 30 || pulse > 250) {
        return false;
    }

    return true;
}